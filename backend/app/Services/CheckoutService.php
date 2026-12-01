<?php

namespace App\Services;

use App\Enums\PaymentMethod;
use App\Enums\SaleStatus;
use App\Enums\StockMovementType;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\User;
use Closure;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Turns a cart into a completed sale. The most important workflow in the app.
 *
 * Guarantees:
 *  - Prices come from the database, never from the client.
 *  - Money is calculated with bcmath on decimal strings (no floats).
 *  - Everything happens in one transaction: sale, items, stock and ledger are
 *    saved together or not at all.
 *  - Products are locked (SELECT … FOR UPDATE) before stock is checked, so
 *    two checkouts can't both sell the last unit. Locks are taken in product
 *    id order, so two carts with the same products can't deadlock.
 *  - The idempotency key makes retries safe: the same key returns the same sale.
 */
class CheckoutService
{
    /** bcmath scale: two decimal places, like the DECIMAL(12,2) columns. */
    private const SCALE = 2;

    /**
     * TESTS ONLY: runs inside the transaction right after the products are
     * locked. The concurrency test uses it to hold the lock for a moment, so a
     * second checkout is guaranteed to arrive while the first is in progress.
     */
    public static ?Closure $afterLockingForTests = null;

    public function __construct(
        private readonly StockService $stock,
        private readonly ReceiptNumberGenerator $receipts,
    ) {}

    /**
     * @param  list<array{product_id: int, quantity: int}>  $items
     * @param  string|null  $amountTendered  cash given by the customer; ignored for card
     * @param  string  $discount  fixed amount off the subtotal, e.g. "1.50"
     *
     * @throws ValidationException  unavailable product, not enough stock, bad payment
     */
    public function checkout(
        User $cashier,
        array $items,
        PaymentMethod $paymentMethod,
        ?string $amountTendered,
        string $discount,
        string $idempotencyKey,
        ?int $customerId = null,
    ): Sale {
        // A retry of a request that already succeeded: return that sale.
        if ($existing = Sale::where('idempotency_key', $idempotencyKey)->first()) {
            return $existing;
        }

        try {
            return DB::transaction(fn () => $this->createSale($cashier, $items, $paymentMethod, $amountTendered, $discount, $idempotencyKey, $customerId));
        } catch (UniqueConstraintViolationException $e) {
            // Two identical requests raced past the check above; the other one won.
            $existing = Sale::where('idempotency_key', $idempotencyKey)->first();
            if ($existing) {
                return $existing;
            }
            throw $e;
        }
    }

    /** @param  list<array{product_id: int, quantity: int}>  $items */
    private function createSale(
        User $cashier,
        array $items,
        PaymentMethod $paymentMethod,
        ?string $amountTendered,
        string $discount,
        string $idempotencyKey,
        ?int $customerId,
    ): Sale {
        $products = $this->lockProducts(array_column($items, 'product_id'));

        if (static::$afterLockingForTests) {
            (static::$afterLockingForTests)();
        }

        // 1. Check every line before writing anything.
        $lines = [];
        $subtotal = '0.00';
        foreach ($items as $index => $item) {
            $product = $products->get($item['product_id']);

            if (! $product || ! $product->is_active) {
                throw ValidationException::withMessages(["items.{$index}.product_id" => 'This product is no longer available.']);
            }
            if ($product->stock_quantity < $item['quantity']) {
                throw ValidationException::withMessages([
                    "items.{$index}.quantity" => "Only {$product->stock_quantity} of {$product->name} left in stock.",
                ]);
            }

            $lineTotal = bcmul($product->price, (string) $item['quantity'], self::SCALE);
            $subtotal = bcadd($subtotal, $lineTotal, self::SCALE);
            $lines[] = ['product' => $product, 'quantity' => $item['quantity'], 'line_total' => $lineTotal];
        }

        // 2. Totals and payment, all exact decimal strings.
        if (bccomp($discount, $subtotal, self::SCALE) > 0) {
            throw ValidationException::withMessages(['discount' => 'The discount cannot be more than the subtotal.']);
        }
        $total = bcsub($subtotal, $discount, self::SCALE);

        if ($paymentMethod === PaymentMethod::Cash) {
            if ($amountTendered === null || bccomp($amountTendered, $total, self::SCALE) < 0) {
                throw ValidationException::withMessages(['amount_tendered' => 'The cash received must cover the total.']);
            }
            $change = bcsub($amountTendered, $total, self::SCALE);
        } else {
            $amountTendered = $total; // card: the exact total is charged
            $change = '0.00';
        }

        // 3. Write: sale, items, then stock movements through the ledger service.
        $sale = Sale::create([
            'receipt_no' => $this->receipts->next(),
            'user_id' => $cashier->id,
            'customer_id' => $customerId,
            'subtotal' => $subtotal,
            'discount_total' => $discount,
            'total' => $total,
            'amount_tendered' => $amountTendered,
            'change_due' => $change,
            'payment_method' => $paymentMethod,
            'status' => SaleStatus::Completed,
            'idempotency_key' => $idempotencyKey,
        ]);

        foreach ($lines as $line) {
            /** @var Product $product */
            $product = $line['product'];

            SaleItem::create([
                'sale_id' => $sale->id,
                'product_id' => $product->id,
                'product_name' => $product->name,
                'sku' => $product->sku,
                'unit_price' => $product->price,
                'quantity' => $line['quantity'],
                'line_total' => $line['line_total'],
            ]);

            // Same transaction (nested transactions become savepoints); the row is already locked.
            $this->stock->record($product, StockMovementType::Sale, -$line['quantity'], $cashier, $sale->receipt_no, $sale);
        }

        return $sale;
    }

    /**
     * Locks the cart's products for the rest of the transaction.
     * Archived products are excluded: the default query skips soft-deleted rows.
     *
     * @param  list<int>  $ids
     * @return Collection<int, Product>
     */
    private function lockProducts(array $ids): Collection
    {
        return Product::query()
            ->whereIn('id', $ids)
            ->orderBy('id') // consistent lock order prevents deadlocks between two carts
            ->lockForUpdate()
            ->get()
            ->keyBy('id');
    }
}

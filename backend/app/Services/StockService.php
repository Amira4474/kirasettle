<?php

namespace App\Services;

use App\Enums\StockMovementType;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * The ONLY place that changes products.stock_quantity.
 *
 * Every change happens in a database transaction that
 *   1. locks the product row (SELECT … FOR UPDATE), so a concurrent change
 *      waits instead of reading a stale quantity ("lost update"),
 *   2. updates the cached quantity on the product, and
 *   3. appends the movement to the ledger with the resulting balance.
 * Either all of it is saved or none of it.
 */
class StockService
{
    /** Goods received from a supplier. */
    public function stockIn(Product $product, int $quantity, User $user, ?string $note = null): StockMovement
    {
        if ($quantity <= 0) {
            throw ValidationException::withMessages(['quantity' => 'The quantity received must be at least 1.']);
        }

        return $this->record($product, StockMovementType::StockIn, $quantity, $user, $note);
    }

    /** Manual correction (damage, expiry, count difference). Never below zero. */
    public function adjust(Product $product, int $change, User $user, string $reason): StockMovement
    {
        if ($change === 0) {
            throw ValidationException::withMessages(['quantity' => 'The adjustment cannot be zero.']);
        }

        return $this->record($product, StockMovementType::Adjustment, $change, $user, $reason);
    }

    /**
     * Shared by every movement type, including sales in Milestone 9.
     *
     * @param  Model|null  $reference  what caused the movement, e.g. a Sale
     */
    public function record(
        Product $product,
        StockMovementType $type,
        int $change,
        User $user,
        ?string $reason = null,
        ?Model $reference = null,
    ): StockMovement {
        return DB::transaction(function () use ($product, $type, $change, $user, $reason, $reference) {
            // Re-read the product with a row lock: the $product passed in may be stale.
            // withTrashed: voiding a sale returns stock even if the product was archived since.
            $locked = Product::withTrashed()->whereKey($product->getKey())->lockForUpdate()->firstOrFail();
            $newBalance = $locked->stock_quantity + $change;

            if ($newBalance < 0) {
                throw ValidationException::withMessages([
                    'quantity' => "Only {$locked->stock_quantity} in stock: the stock can't go below zero.",
                ]);
            }

            // forceFill: stock_quantity is deliberately not mass-assignable (see Product).
            $locked->forceFill(['stock_quantity' => $newBalance])->save();

            $movement = StockMovement::create([
                'product_id' => $locked->id,
                'user_id' => $user->id,
                'type' => $type,
                'quantity' => $change,
                'balance_after' => $newBalance,
                'reason' => $reason,
                'reference_type' => $reference?->getMorphClass(),
                'reference_id' => $reference?->getKey(),
            ]);

            // Keep the caller's model in step with the database.
            $product->setRawAttributes($locked->getAttributes(), sync: true);

            return $movement;
        });
    }
}

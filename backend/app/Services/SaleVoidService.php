<?php

namespace App\Services;

use App\Enums\SaleStatus;
use App\Enums\StockMovementType;
use App\Exceptions\SaleAlreadyVoided;
use App\Models\Product;
use App\Models\Sale;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Voids (cancels) a completed sale: marks it voided and returns every item's
 * stock through the ledger. The sale itself is kept, with who/when/why.
 */
class SaleVoidService
{
    public function __construct(private readonly StockService $stock) {}

    public function void(Sale $sale, User $admin, string $reason): Sale
    {
        return DB::transaction(function () use ($sale, $admin, $reason) {
            // Lock the sale row: two admins clicking "Void" at once must not both
            // return the stock. The second waits here, then sees "voided".
            $locked = Sale::query()->whereKey($sale->id)->lockForUpdate()->firstOrFail();

            if ($locked->isVoided()) {
                throw new SaleAlreadyVoided;
            }

            $locked->update([
                'status' => SaleStatus::Voided,
                'voided_at' => now(),
                'voided_by' => $admin->id,
                'void_reason' => $reason,
            ]);

            foreach ($locked->items as $item) {
                $product = Product::withTrashed()->findOrFail($item->product_id);
                $this->stock->record($product, StockMovementType::Void, $item->quantity, $admin, "Void {$locked->receipt_no}: {$reason}", $locked);
            }

            return $locked;
        });
    }
}

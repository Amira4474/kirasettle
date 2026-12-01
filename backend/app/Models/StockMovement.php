<?php

namespace App\Models;

use App\Enums\StockMovementType;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

/**
 * One entry in a product's stock ledger (TENANT database). Append-only:
 * create through App\Services\StockService, never update or delete.
 *
 * @property int $id
 * @property int $product_id
 * @property int $user_id
 * @property StockMovementType $type
 * @property int $quantity
 * @property int $balance_after
 * @property string|null $reason
 * @property \Illuminate\Support\Carbon $created_at
 */
#[Fillable(['product_id', 'user_id', 'type', 'quantity', 'balance_after', 'reason', 'reference_type', 'reference_id'])]
class StockMovement extends Model
{
    public const UPDATED_AT = null; // never updated

    protected function casts(): array
    {
        return [
            'type' => StockMovementType::class,
            'quantity' => 'integer',
            'balance_after' => 'integer',
            'created_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Product, $this> */
    public function product(): BelongsTo
    {
        // withTrashed: the history of an archived product must stay readable.
        return $this->belongsTo(Product::class)->withTrashed();
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** The sale (or other record) that caused this movement, if any. */
    public function reference(): MorphTo
    {
        return $this->morphTo();
    }
}

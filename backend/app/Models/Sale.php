<?php

namespace App\Models;

use App\Enums\PaymentMethod;
use App\Enums\SaleStatus;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * A completed POS transaction (TENANT database). Created only by
 * App\Services\CheckoutService. Money attributes are decimal strings.
 *
 * @property int $id
 * @property string $receipt_no
 * @property int $user_id
 * @property string $subtotal
 * @property string $discount_total
 * @property string $total
 * @property string $amount_tendered
 * @property string $change_due
 * @property PaymentMethod $payment_method
 * @property SaleStatus $status
 * @property string $idempotency_key
 */
#[Fillable(['receipt_no', 'user_id', 'subtotal', 'discount_total', 'total', 'amount_tendered', 'change_due', 'payment_method', 'status', 'idempotency_key'])]
class Sale extends Model
{
    protected function casts(): array
    {
        return [
            'subtotal' => 'decimal:2',
            'discount_total' => 'decimal:2',
            'total' => 'decimal:2',
            'amount_tendered' => 'decimal:2',
            'change_due' => 'decimal:2',
            'payment_method' => PaymentMethod::class,
            'status' => SaleStatus::class,
        ];
    }

    /** @return HasMany<SaleItem, $this> */
    public function items(): HasMany
    {
        return $this->hasMany(SaleItem::class);
    }

    /** The cashier who made the sale. @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}

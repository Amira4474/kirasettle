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
 * @property int|null $customer_id
 * @property \Illuminate\Support\Carbon|null $voided_at
 * @property int|null $voided_by
 * @property string|null $void_reason
 */
#[Fillable(['receipt_no', 'user_id', 'customer_id', 'subtotal', 'discount_total', 'total', 'amount_tendered', 'change_due', 'payment_method', 'status', 'idempotency_key', 'voided_at', 'voided_by', 'void_reason'])]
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
            'voided_at' => 'datetime',
        ];
    }

    public function isVoided(): bool
    {
        return $this->status === SaleStatus::Voided;
    }

    /** @return BelongsTo<Customer, $this> */
    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    /** The admin who voided the sale. @return BelongsTo<User, $this> */
    public function voidedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'voided_by');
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

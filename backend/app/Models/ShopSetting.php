<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * The shop's settings: one row (id 1) in the TENANT database.
 *
 * @property string $currency ISO 4217, e.g. "MYR"
 * @property string $timezone IANA name, e.g. "Asia/Kuala_Lumpur"
 * @property string|null $receipt_header
 * @property string|null $receipt_footer
 */
#[Fillable(['currency', 'timezone', 'receipt_header', 'receipt_footer'])]
class ShopSetting extends Model
{
    protected $table = 'settings';

    /** Currencies the shop can choose: ISO 4217 codes. */
    public const CURRENCIES = ['MYR', 'SGD', 'IDR', 'THB', 'PHP', 'VND', 'BND', 'USD', 'EUR', 'GBP', 'AUD', 'JPY', 'CNY', 'INR'];

    /** The shop's settings row (created by the migration; recreated with defaults if missing). */
    public static function current(): self
    {
        return static::query()->firstOrCreate(['id' => 1]);
    }
}

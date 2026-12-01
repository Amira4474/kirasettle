<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * One line of a sale, with snapshots of the product's name, SKU and price
 * at the moment of sale.
 *
 * @property int $id
 * @property int $sale_id
 * @property int $product_id
 * @property string $product_name
 * @property string $sku
 * @property string $unit_price
 * @property int $quantity
 * @property string $line_total
 */
#[Fillable(['sale_id', 'product_id', 'product_name', 'sku', 'unit_price', 'quantity', 'line_total'])]
class SaleItem extends Model
{
    public $timestamps = false; // the sale's created_at is the time

    protected function casts(): array
    {
        return [
            'unit_price' => 'decimal:2',
            'line_total' => 'decimal:2',
            'quantity' => 'integer',
        ];
    }
}

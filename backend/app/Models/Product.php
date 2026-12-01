<?php

namespace App\Models;

use Database\Factories\ProductFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * A product in a shop's catalogue (TENANT database).
 *
 * Money attributes are cast with "decimal:2": PHP gets them as strings such
 * as "12.50", never floats, so no rounding errors creep in.
 *
 * @property int $id
 * @property int $category_id
 * @property string $sku
 * @property string|null $barcode
 * @property string $name
 * @property string|null $description
 * @property string $price
 * @property string|null $cost
 * @property int $stock_quantity
 * @property int $reorder_level
 * @property bool $is_active
 * @property-read Category $category
 */
// stock_quantity is deliberately NOT fillable: it only changes through stock movements (Milestone 8).
#[Fillable(['category_id', 'sku', 'barcode', 'name', 'description', 'price', 'cost', 'reorder_level', 'is_active'])]
class Product extends Model
{
    /** @use HasFactory<ProductFactory> */
    use HasFactory, SoftDeletes;

    /**
     * Defaults the model knows about before it is saved. The database also
     * defaults stock to 0, but without this a freshly created model would
     * report null until reloaded.
     */
    protected $attributes = [
        'stock_quantity' => 0,
    ];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
            'cost' => 'decimal:2',
            'stock_quantity' => 'integer',
            'reorder_level' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    /** @return BelongsTo<Category, $this> */
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function isLowStock(): bool
    {
        return $this->stock_quantity <= $this->reorder_level;
    }
}

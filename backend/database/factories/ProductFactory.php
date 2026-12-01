<?php

namespace Database\Factories;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Product>
 */
class ProductFactory extends Factory
{
    public function definition(): array
    {
        return [
            'category_id' => Category::factory(),
            'sku' => strtoupper(fake()->unique()->bothify('SKU-####-??')),
            'barcode' => fake()->optional()->ean13(),
            'name' => ucfirst(fake()->words(2, true)),
            'description' => null,
            'price' => fake()->randomFloat(2, 1, 200),
            'cost' => fake()->randomFloat(2, 0.5, 100),
            'reorder_level' => 5,
            'is_active' => true,
        ];
    }

    public function inactive(): static
    {
        return $this->state(fn () => ['is_active' => false]);
    }

    /** Stock can't be mass-assigned (see Product), so set it after creation. */
    public function withStock(int $quantity): static
    {
        return $this->afterCreating(fn (Product $product) => $product->forceFill(['stock_quantity' => $quantity])->save());
    }
}

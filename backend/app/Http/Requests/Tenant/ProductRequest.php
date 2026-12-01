<?php

namespace App\Http\Requests\Tenant;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** Create and update a product (see CategoryRequest for the shared-request idea). */
class ProductRequest extends FormRequest
{
    /** Largest value DECIMAL(12,2) can hold. */
    private const MAX_MONEY = '9999999999.99';

    public function authorize(): bool
    {
        return true; // ProductPolicy is checked in the controller
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        /** @var Product|null $product */
        $product = $this->route('product');

        return [
            'category_id' => ['required', 'integer', Rule::exists(Category::class, 'id')],
            // unique() also counts archived (soft-deleted) products: the database index does too.
            'sku' => ['required', 'string', 'max:64', 'regex:/^[A-Z0-9._-]+$/', Rule::unique(Product::class, 'sku')->ignore($product)],
            'barcode' => ['nullable', 'string', 'max:64', 'regex:/^[A-Za-z0-9-]+$/', Rule::unique(Product::class, 'barcode')->ignore($product)],
            'name' => ['required', 'string', 'max:150'],
            'description' => ['nullable', 'string', 'max:1000'],
            // Money must arrive as a JSON *string* ("12.50"). A JSON number may already
            // be a rounded binary float (0.1 + 0.2 = 0.30000000000000004) by the time
            // PHP sees it. decimal:0,2 = at most two decimal places ("12", "12.5", "12.50").
            'price' => ['required', 'string', 'decimal:0,2', 'min:0', 'max:'.self::MAX_MONEY],
            'cost' => ['nullable', 'string', 'decimal:0,2', 'min:0', 'max:'.self::MAX_MONEY],
            'reorder_level' => ['required', 'integer', 'min:0', 'max:1000000'],
            'is_active' => ['required', 'boolean'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'sku.regex' => 'The SKU may only contain letters, numbers, dots, dashes and underscores.',
            'sku.unique' => 'This SKU is already used by another product (possibly an archived one).',
            'barcode.unique' => 'This barcode is already used by another product (possibly an archived one).',
            'price.string' => 'Send the price as text, e.g. "12.50".',
            'cost.string' => 'Send the cost as text, e.g. "7.20".',
            'price.decimal' => 'The price must be an amount with at most two decimals, e.g. 12.50.',
            'cost.decimal' => 'The cost must be an amount with at most two decimals, e.g. 7.20.',
        ];
    }

    /** SKUs are case-insensitive for people: store them upper-case ("bev-01" → "BEV-01"). */
    protected function prepareForValidation(): void
    {
        if (is_string($this->sku)) {
            $this->merge(['sku' => strtoupper(trim($this->sku))]);
        }
    }
}

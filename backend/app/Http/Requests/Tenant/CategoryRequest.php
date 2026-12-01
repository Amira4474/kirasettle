<?php

namespace App\Http\Requests\Tenant;

use App\Models\Category;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Create and update a category. One request class for both: the only
 * difference is that on update the category's own name doesn't count as a
 * duplicate (Rule::unique()->ignore()).
 */
class CategoryRequest extends FormRequest
{
    public function authorize(): bool
    {
        // Authorisation happens in the controller via CategoryPolicy.
        return true;
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        /** @var Category|null $category  null when creating */
        $category = $this->route('category');

        return [
            'name' => ['required', 'string', 'max:100', Rule::unique(Category::class, 'name')->ignore($category)],
            'description' => ['nullable', 'string', 'max:500'],
        ];
    }

    /** Trim, and turn an empty description into NULL rather than "". */
    protected function prepareForValidation(): void
    {
        $this->merge([
            'name' => is_string($this->name) ? trim($this->name) : $this->name,
            'description' => is_string($this->description) && trim($this->description) !== '' ? trim($this->description) : null,
        ]);
    }
}

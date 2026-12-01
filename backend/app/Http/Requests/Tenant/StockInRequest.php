<?php

namespace App\Http\Requests\Tenant;

use Illuminate\Foundation\Http\FormRequest;

/** POST /products/{product}/stock-in */
class StockInRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // StockMovementPolicy is checked in the controller
    }

    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        return [
            'quantity' => ['required', 'integer', 'min:1', 'max:1000000'],
            'note' => ['nullable', 'string', 'max:255'], // e.g. supplier invoice number
        ];
    }
}

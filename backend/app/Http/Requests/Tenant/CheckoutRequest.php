<?php

namespace App\Http\Requests\Tenant;

use App\Enums\PaymentMethod;
use App\Models\Customer;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * POST /api/v1/sales with an Idempotency-Key header.
 *
 * Note what is NOT here: prices and totals. The client says what and how many;
 * the server decides what it costs.
 */
class CheckoutRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // SalePolicy::create is checked in the controller
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'idempotency_key' => ['required', 'string', 'max:100'],
            'items' => ['required', 'array', 'min:1', 'max:100'],
            'items.*.product_id' => ['required', 'integer', 'distinct'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:1000'],
            'payment_method' => ['required', Rule::enum(PaymentMethod::class)],
            // Money as strings, as everywhere else in the API.
            'amount_tendered' => ['nullable', 'required_if:payment_method,cash', 'string', 'decimal:0,2', 'min:0', 'max:9999999999.99'],
            'discount' => ['nullable', 'string', 'decimal:0,2', 'min:0', 'max:9999999999.99'],
            'customer_id' => ['nullable', 'integer', Rule::exists(Customer::class, 'id')],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'idempotency_key.required' => 'Missing Idempotency-Key header.',
            'items.required' => 'The cart is empty.',
            'items.*.product_id.distinct' => 'Each product may appear only once; change its quantity instead.',
            'amount_tendered.required_if' => 'Enter the cash received.',
        ];
    }

    /** The key travels as a header (it describes the request, not the sale); validate it with the rest. */
    protected function prepareForValidation(): void
    {
        $this->merge(['idempotency_key' => $this->header('Idempotency-Key')]);
    }
}

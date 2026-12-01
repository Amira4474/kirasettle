<?php

namespace App\Http\Requests\Tenant;

use Illuminate\Foundation\Http\FormRequest;

/** Create and update a customer. Phone and email are optional but validated when given. */
class CustomerRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // CustomerPolicy is checked in the controller
    }

    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:150'],
            'phone' => ['nullable', 'string', 'max:30', 'regex:/^[0-9+()\s-]+$/'],
            'email' => ['nullable', 'email', 'max:150'],
            'notes' => ['nullable', 'string', 'max:500'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return ['phone.regex' => 'The phone number may only contain digits, spaces and + ( ) -.'];
    }
}

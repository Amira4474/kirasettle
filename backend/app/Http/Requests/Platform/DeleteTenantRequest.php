<?php

namespace App\Http\Requests\Platform;

use App\Models\Central\Tenant;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** DELETE /platform/tenants/{tenant}: the admin must type the shop's id to confirm. */
class DeleteTenantRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        /** @var Tenant $tenant */
        $tenant = $this->route('tenant');

        return ['confirm' => ['required', 'string', Rule::in([$tenant->id])]];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return ['confirm.in' => 'Type the shop address exactly to confirm.'];
    }
}

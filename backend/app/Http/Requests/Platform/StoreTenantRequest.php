<?php

namespace App\Http\Requests\Platform;

use App\Services\Platform\TenantProvisioningService;
use Illuminate\Foundation\Http\FormRequest;

/** POST /platform/tenants: a new shop and its first admin. */
class StoreTenantRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // the route already requires a signed-in platform admin
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        // Same rules the service enforces, so the form gets field-level errors.
        return TenantProvisioningService::rules();
    }

    /** @return array<string, string> */
    public function attributes(): array
    {
        return ['id' => 'shop address', 'name' => 'shop name', 'admin_name' => 'admin name', 'admin_email' => 'admin email'];
    }

    /** Normalise before validating: "  Acme " → "acme". */
    protected function prepareForValidation(): void
    {
        if (is_string($this->input('id'))) {
            $this->merge(['id' => strtolower(trim($this->input('id')))]);
        }
    }
}

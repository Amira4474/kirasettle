<?php

namespace App\Http\Requests\Platform;

use App\Models\Central\Tenant;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** POST /platform/migrations/run: { tenant_ids?: string[] }, all tenants when omitted. */
class RunMigrationsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'tenant_ids' => ['sometimes', 'array', 'min:1'],
            'tenant_ids.*' => ['string', Rule::exists(Tenant::class, 'id')],
        ];
    }

    /** @return list<string>|null */
    public function tenantIds(): ?array
    {
        return $this->has('tenant_ids') ? array_values($this->validated('tenant_ids')) : null;
    }
}

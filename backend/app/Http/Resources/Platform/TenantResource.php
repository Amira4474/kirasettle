<?php

namespace App\Http\Resources\Platform;

use App\Models\Central\Tenant;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * A tenant as the PLATFORM CONSOLE sees it: more than the shop's own public
 * App\Http\Resources\TenantResource (database name, provisioning error).
 *
 * @mixin Tenant
 */
class TenantResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'status' => $this->status->value,
            'url' => 'http://'.$this->id.'.'.config('tenancy.base_domain'),
            'database' => $this->database()->getName(),
            'provisioning_error' => $this->provisioning_error,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}

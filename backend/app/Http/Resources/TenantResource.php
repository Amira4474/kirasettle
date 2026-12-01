<?php

namespace App\Http\Resources;

use App\Models\Central\Tenant;
use App\Models\ShopSetting;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Public information about a tenant, as the SPA sees it.
 *
 * An API Resource decides exactly which fields leave the server. The Tenant
 * model also holds internal data (database name, provisioning errors) that
 * must never reach the browser; returning the model directly would leak it.
 *
 * @mixin Tenant
 */
class TenantResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $settings = ShopSetting::current();

        return [
            'id' => $this->id,
            'name' => $this->name,
            'status' => $this->status->value,
            // Not secret, and the SPA needs them before anyone signs in
            // (formatting money, showing dates in the shop's time).
            'currency' => $settings->currency,
            'timezone' => $settings->timezone,
        ];
    }
}

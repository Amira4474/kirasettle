<?php

namespace App\Http\Resources;

use App\Models\ShopSetting;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * The shop's settings plus its display name, which lives on the central
 * tenants table but is edited on the same settings page.
 *
 * @mixin ShopSetting
 */
class SettingsResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'name' => tenant('name'),
            'currency' => $this->currency,
            'timezone' => $this->timezone,
            'receipt_header' => $this->receipt_header,
            'receipt_footer' => $this->receipt_footer,
        ];
    }
}

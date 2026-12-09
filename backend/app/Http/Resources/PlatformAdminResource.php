<?php

namespace App\Http\Resources;

use App\Models\Central\PlatformAdmin;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * A platform admin as the SPA sees them. Same shape as UserResource, so the
 * frontend can use one "authenticated user" type for both areas.
 *
 * @mixin PlatformAdmin
 */
class PlatformAdminResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'role' => 'platform_admin',
            'is_active' => $this->is_active,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}

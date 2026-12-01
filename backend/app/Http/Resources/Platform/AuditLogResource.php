<?php

namespace App\Http\Resources\Platform;

use App\Models\Central\PlatformAuditLog;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin PlatformAuditLog */
class AuditLogResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'action' => $this->action,
            'tenant_id' => $this->tenant_id,
            // null = performed from artisan (the console shows "System")
            'admin' => $this->admin ? ['id' => $this->admin->id, 'name' => $this->admin->name] : null,
            'meta' => $this->meta,
            'created_at' => $this->created_at->toIso8601String(),
        ];
    }
}

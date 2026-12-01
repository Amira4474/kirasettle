<?php

namespace App\Services\Platform;

use App\Models\Central\PlatformAuditLog;
use App\Models\Central\Tenant;
use Illuminate\Support\Facades\Auth;

/**
 * Records platform actions in the central audit log.
 *
 * The actor is the signed-in platform admin, or null when the action came
 * from artisan (shown as "System" in the console).
 */
class AuditLogger
{
    /** @param  array<string, mixed>  $meta */
    public function record(string $action, Tenant|string|null $tenant = null, array $meta = []): PlatformAuditLog
    {
        return PlatformAuditLog::create([
            'platform_admin_id' => Auth::guard('platform')->id(),
            'action' => $action,
            'tenant_id' => $tenant instanceof Tenant ? $tenant->id : $tenant,
            'meta' => $meta === [] ? null : $meta,
        ]);
    }
}

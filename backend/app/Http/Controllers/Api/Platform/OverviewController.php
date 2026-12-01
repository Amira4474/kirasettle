<?php

namespace App\Http\Controllers\Api\Platform;

use App\Enums\TenantStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\Platform\AuditLogResource;
use App\Http\Resources\Platform\TenantResource;
use App\Models\Central\PlatformAuditLog;
use App\Models\Central\Tenant;
use Illuminate\Http\JsonResponse;

class OverviewController extends Controller
{
    /** GET /platform/overview: numbers and recent activity for the console's home page. */
    public function __invoke(): JsonResponse
    {
        // One grouped query instead of one COUNT per status.
        $counts = Tenant::query()->toBase()
            ->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $byStatus = collect(TenantStatus::cases())
            ->mapWithKeys(fn (TenantStatus $status) => [$status->value => (int) ($counts[$status->value] ?? 0)]);

        return response()->json([
            'data' => [
                'tenants' => ['total' => $byStatus->sum(), ...$byStatus->all()],
                'recent_tenants' => TenantResource::collection(Tenant::latest()->limit(5)->get()),
                'recent_activity' => AuditLogResource::collection(
                    PlatformAuditLog::with('admin')->latest('created_at')->latest('id')->limit(5)->get()
                ),
            ],
        ]);
    }
}

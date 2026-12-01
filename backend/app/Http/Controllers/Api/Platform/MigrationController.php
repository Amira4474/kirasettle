<?php

namespace App\Http\Controllers\Api\Platform;

use App\Http\Controllers\Controller;
use App\Http\Requests\Platform\RunMigrationsRequest;
use App\Http\Resources\Platform\MigrationRunResource;
use App\Models\Central\Tenant;
use App\Models\Central\TenantMigrationRun;
use App\Services\Platform\TenantMigrationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class MigrationController extends Controller
{
    /** GET /platform/migrations/status: pending tenant migrations per tenant. */
    public function status(TenantMigrationService $migrations): JsonResponse
    {
        $tenants = $migrations->migratableTenants()->map(fn (Tenant $tenant) => [
            'tenant_id' => $tenant->id,
            'name' => $tenant->name,
            'status' => $tenant->status->value,
            'pending' => $migrations->pendingMigrations($tenant),
        ]);

        return response()->json(['data' => $tenants->values()]);
    }

    /** POST /platform/migrations/run  body: { tenant_ids?: string[] } */
    public function run(RunMigrationsRequest $request, TenantMigrationService $migrations): AnonymousResourceCollection
    {
        $runs = $migrations->runMany($request->tenantIds());

        return MigrationRunResource::collection($runs->load('admin'));
    }

    /** GET /platform/migrations/runs?tenant_id=&page= */
    public function runs(Request $request): AnonymousResourceCollection
    {
        $runs = TenantMigrationRun::query()
            ->with('admin')
            ->when($request->string('tenant_id')->toString(), fn ($query, $id) => $query->where('tenant_id', $id))
            ->latest('started_at')
            ->latest('id')
            ->paginate(20)
            ->withQueryString();

        return MigrationRunResource::collection($runs);
    }
}

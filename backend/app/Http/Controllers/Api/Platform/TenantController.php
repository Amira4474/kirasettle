<?php

namespace App\Http\Controllers\Api\Platform;

use App\Enums\TenantStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Platform\DeleteTenantRequest;
use App\Http\Requests\Platform\StoreTenantRequest;
use App\Http\Resources\Platform\TenantResource;
use App\Models\Central\Tenant;
use App\Services\Platform\TenantLifecycleService;
use App\Services\Platform\TenantProvisioningService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/**
 * Tenant management for the platform console (admin.localhost).
 * HTTP only: the work happens in the Platform services.
 */
class TenantController extends Controller
{
    /** GET /platform/tenants?search=&status=&page= */
    public function index(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', Rule::enum(TenantStatus::class)],
        ]);

        $tenants = Tenant::query()
            ->when($filters['search'] ?? null, function ($query, string $search) {
                $query->where(fn ($q) => $q->where('id', 'like', "%{$search}%")->orWhere('name', 'like', "%{$search}%"));
            })
            ->when($filters['status'] ?? null, fn ($query, string $status) => $query->where('status', $status))
            ->latest()
            ->paginate(15)
            ->withQueryString();

        // A paginator in a resource collection becomes { data, links, meta }.
        return TenantResource::collection($tenants);
    }

    /** POST /platform/tenants → 201, includes the first admin's password ONCE. */
    public function store(StoreTenantRequest $request, TenantProvisioningService $provisioning): JsonResponse
    {
        $password = Str::password(16, symbols: false);

        $tenant = $provisioning->provision(
            id: $request->validated('id'),
            name: $request->validated('name'),
            adminName: $request->validated('admin_name'),
            adminEmail: $request->validated('admin_email'),
            adminPassword: $password,
        );

        return (new TenantResource($tenant))
            ->additional(['admin' => ['email' => $request->validated('admin_email'), 'password' => $password]])
            ->response()
            ->setStatusCode(201);
    }

    /** GET /platform/tenants/{tenant} */
    public function show(Tenant $tenant): TenantResource
    {
        return new TenantResource($tenant);
    }

    /** POST /platform/tenants/{tenant}/suspend */
    public function suspend(Tenant $tenant, TenantLifecycleService $lifecycle): TenantResource
    {
        return new TenantResource($lifecycle->suspend($tenant));
    }

    /** POST /platform/tenants/{tenant}/activate */
    public function activate(Tenant $tenant, TenantLifecycleService $lifecycle): TenantResource
    {
        return new TenantResource($lifecycle->activate($tenant));
    }

    /** DELETE /platform/tenants/{tenant}  body: { confirm: "<tenant id>" } */
    public function destroy(DeleteTenantRequest $request, Tenant $tenant, TenantLifecycleService $lifecycle): Response
    {
        $lifecycle->delete($tenant);

        return response()->noContent();
    }
}

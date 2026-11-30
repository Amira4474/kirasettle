<?php

namespace App\Http\Middleware;

use App\Enums\TenantStatus;
use App\Models\Central\Tenant;
use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Stancl\Tenancy\Contracts\TenantCouldNotBeIdentifiedException;
use Stancl\Tenancy\Middleware\InitializeTenancyBySubdomain as BaseInitializeTenancyBySubdomain;
use Symfony\Component\HttpFoundation\Response;

/**
 * Identifies the tenant from the request host and switches to its database.
 *
 *   acme.localhost        → tenant "acme"
 *   localhost, admin.*    → 404 tenant_not_found (central domains)
 *   shop.acme.localhost   → 404 tenant_not_found (only one label allowed)
 *   suspended tenant      → 403 tenant_suspended
 *   provisioning/failed   → 503 tenant_unavailable
 *
 * Differences from stancl's version:
 *  - Stricter host parsing that matches the frontend's getAppContext(). stancl
 *    takes the first label of any host ending in a central domain, so
 *    "shop.acme.localhost" would resolve to tenant "shop".
 *  - The tenant's status is checked BEFORE tenancy initialises, so a tenant
 *    whose database doesn't exist (yet) gets a clean JSON error, not a 500.
 *  - Errors are JSON with a machine-readable `code` the SPA can switch on.
 */
class InitializeTenancyBySubdomain extends BaseInitializeTenancyBySubdomain
{
    public function handle($request, Closure $next): Response
    {
        $subdomain = $this->makeSubdomain($request->getHost());

        if ($subdomain === null) {
            return $this->tenantNotFound();
        }

        try {
            /** @var Tenant $tenant */
            $tenant = $this->resolver->resolve($subdomain);
        } catch (TenantCouldNotBeIdentifiedException) {
            return $this->tenantNotFound();
        }

        if (! $tenant->status->canServeRequests()) {
            return $this->tenantUnavailable($tenant);
        }

        // Switches the default DB connection to tenant_<id> for the rest of the request.
        $this->tenancy->initialize($tenant);

        return $next($request);
    }

    /** Returns the tenant's subdomain, or null if the host isn't a tenant host. */
    protected function makeSubdomain(string $hostname): ?string
    {
        $hostname = strtolower($hostname);
        $suffix = '.'.config('tenancy.base_domain');

        if (in_array($hostname, config('tenancy.central_domains'), true) || ! str_ends_with($hostname, $suffix)) {
            return null;
        }

        $subdomain = substr($hostname, 0, -strlen($suffix));

        return ($subdomain === '' || str_contains($subdomain, '.')) ? null : $subdomain;
    }

    private function tenantNotFound(): JsonResponse
    {
        return response()->json([
            'message' => 'This shop does not exist.',
            'code' => 'tenant_not_found',
        ], 404);
    }

    private function tenantUnavailable(Tenant $tenant): JsonResponse
    {
        if ($tenant->status === TenantStatus::Suspended) {
            return response()->json([
                'message' => 'This shop has been suspended. Please contact KiraSettle support.',
                'code' => 'tenant_suspended',
            ], 403);
        }

        return response()->json([
            'message' => 'This shop is not available yet.',
            'code' => 'tenant_unavailable',
        ], 503);
    }
}

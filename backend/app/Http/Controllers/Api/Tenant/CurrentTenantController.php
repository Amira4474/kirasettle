<?php

namespace App\Http\Controllers\Api\Tenant;

use App\Http\Controllers\Controller;
use App\Http\Resources\TenantResource;

/**
 * GET {tenant}.localhost/api/v1/tenant
 *
 * The shop the current subdomain belongs to. Public (no login): the SPA needs
 * the business name for its login page and layout. Unknown, suspended and
 * unavailable tenants never reach this controller (see the middleware).
 */
class CurrentTenantController extends Controller
{
    public function __invoke(): TenantResource
    {
        // tenant() returns the tenant initialised by InitializeTenancyBySubdomain.
        return new TenantResource(tenant());
    }
}

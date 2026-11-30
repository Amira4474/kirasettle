<?php

declare(strict_types=1);

use App\Http\Controllers\Api\Tenant\CurrentTenantController;
use App\Http\Middleware\InitializeTenancyBySubdomain;
use Illuminate\Support\Facades\Route;

/*
| TENANT API routes: served on {tenant}.localhost/api/v1/...
|
| Every route here runs inside the tenant's own database. Registered by
| App\Providers\TenancyServiceProvider (not by bootstrap/app.php), so the
| "api" middleware group is applied explicitly.
|
| Central routes (routes/api.php) stay on the central database. A request to
| a tenant route on a central host (localhost, admin.localhost) gets a 404.
*/

Route::middleware(['api', InitializeTenancyBySubdomain::class])
    ->prefix('api/v1')
    ->name('tenant.')
    ->group(function () {
        Route::get('/tenant', CurrentTenantController::class)->name('current');
    });

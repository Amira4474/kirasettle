<?php

use App\Http\Controllers\Api\HealthController;
use App\Http\Controllers\Api\Platform\AuditLogController;
use App\Http\Controllers\Api\Platform\AuthController as PlatformAuthController;
use App\Http\Controllers\Api\Platform\MigrationController;
use App\Http\Controllers\Api\Platform\OverviewController;
use App\Http\Controllers\Api\Platform\TenantController;
use Illuminate\Support\Facades\Route;

/*
| CENTRAL API routes. Laravel prefixes everything in this file with /api and
| applies the "api" middleware group (including Sanctum's stateful session
| handling for requests from our SPA). They use the central database.
|
| Versioning the URL (/api/v1) lets a future v2 coexist without breaking the SPA.
| Tenant routes live in routes/tenant.php.
*/

Route::prefix('v1')->group(function () {
    // Any host: used by the SPA's status card and by monitoring.
    Route::get('/health', HealthController::class)->name('api.v1.health');

    // Platform console API: only on the platform host (admin.localhost).
    // On any other host these URLs simply don't exist (404).
    Route::domain(config('tenancy.platform_domain'))
        ->prefix('platform')
        ->name('platform.')
        ->group(function () {
            Route::post('/auth/login', [PlatformAuthController::class, 'login'])->name('auth.login');

            Route::middleware('auth:platform')->group(function () {
                Route::get('/auth/me', [PlatformAuthController::class, 'me'])->name('auth.me');
                Route::post('/auth/logout', [PlatformAuthController::class, 'logout'])->name('auth.logout');
                Route::put('/auth/password', [PlatformAuthController::class, 'updatePassword'])->middleware('throttle:password-change')->name('auth.password');

                Route::get('/overview', OverviewController::class)->name('overview');

                Route::get('/tenants', [TenantController::class, 'index'])->name('tenants.index');
                Route::post('/tenants', [TenantController::class, 'store'])->name('tenants.store');
                Route::get('/tenants/{tenant}', [TenantController::class, 'show'])->name('tenants.show');
                Route::post('/tenants/{tenant}/suspend', [TenantController::class, 'suspend'])->name('tenants.suspend');
                Route::post('/tenants/{tenant}/activate', [TenantController::class, 'activate'])->name('tenants.activate');
                Route::delete('/tenants/{tenant}', [TenantController::class, 'destroy'])->name('tenants.destroy');

                Route::get('/migrations/status', [MigrationController::class, 'status'])->name('migrations.status');
                Route::post('/migrations/run', [MigrationController::class, 'run'])->name('migrations.run');
                Route::get('/migrations/runs', [MigrationController::class, 'runs'])->name('migrations.runs');

                Route::get('/audit-logs', [AuditLogController::class, 'index'])->name('audit-logs.index');
            });
        });
});

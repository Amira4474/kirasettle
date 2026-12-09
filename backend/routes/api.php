<?php

use App\Http\Controllers\Api\HealthController;
use App\Http\Controllers\Api\Platform\AuditLogController;
use App\Http\Controllers\Api\Platform\AuthController as PlatformAuthController;
use App\Http\Controllers\Api\Platform\MigrationController;
use App\Http\Controllers\Api\Platform\OverviewController;
use App\Http\Controllers\Api\Platform\PlatformAdminController;
use App\Http\Controllers\Api\Platform\TenantController;
use App\Http\Middleware\AuthenticatePlatformSession;
use App\Http\Middleware\EnsureUserIsActive;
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
        // Signed out when the password changed elsewhere. On the login route too,
        // so a new session remembers its password from the very first response.
        ->middleware(AuthenticatePlatformSession::class)
        ->group(function () {
            Route::post('/auth/login', [PlatformAuthController::class, 'login'])->name('auth.login');

            // EnsureUserIsActive: a deactivated admin is signed out on their next request.
            Route::middleware(['auth:platform', EnsureUserIsActive::class.':platform'])->group(function () {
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

                Route::get('/admins', [PlatformAdminController::class, 'index'])->name('admins.index');
                Route::post('/admins', [PlatformAdminController::class, 'store'])->name('admins.store');
                Route::put('/admins/{admin}', [PlatformAdminController::class, 'update'])->name('admins.update');
                Route::post('/admins/{admin}/reset-password', [PlatformAdminController::class, 'resetPassword'])->name('admins.reset-password');

                Route::get('/audit-logs', [AuditLogController::class, 'index'])->name('audit-logs.index');
            });
        });
});

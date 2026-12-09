<?php

declare(strict_types=1);

use App\Http\Controllers\Api\Tenant\AuthController;
use App\Http\Controllers\Api\Tenant\CategoryController;
use App\Http\Controllers\Api\Tenant\CurrentTenantController;
use App\Http\Controllers\Api\Tenant\CustomerController;
use App\Http\Controllers\Api\Tenant\DashboardController;
use App\Http\Controllers\Api\Tenant\ProductController;
use App\Http\Controllers\Api\Tenant\ReportController;
use App\Http\Controllers\Api\Tenant\SaleController;
use App\Http\Controllers\Api\Tenant\SettingsController;
use App\Http\Controllers\Api\Tenant\StockController;
use App\Http\Controllers\Api\Tenant\UserController;
use App\Http\Middleware\EnsureUserIsActive;
use App\Http\Middleware\InitializeTenancyBySubdomain;
use App\Http\Middleware\ScopeTenantSessions;
use Illuminate\Support\Facades\Route;
use Laravel\Sanctum\Http\Middleware\AuthenticateSession;

/*
| TENANT API routes: served on {tenant}.localhost/api/v1/...
|
| Every route here runs inside the tenant's own database. Registered by
| App\Providers\TenancyServiceProvider (not by bootstrap/app.php), so the
| "api" middleware group is applied explicitly.
|
| Middleware order (enforced by priority in TenancyServiceProvider):
|   identify tenant → Sanctum session/CSRF → bind session to tenant
|   → AuthenticateSession (log out if the password changed) → auth
|
| Central routes (routes/api.php) stay on the central database. A request to
| a tenant route on a central host (localhost, admin.localhost) gets a 404.
*/

Route::middleware(['api', InitializeTenancyBySubdomain::class, ScopeTenantSessions::class, AuthenticateSession::class])
    ->prefix('api/v1')
    ->name('tenant.')
    ->group(function () {
        // Public
        Route::get('/tenant', CurrentTenantController::class)->name('current');
        Route::post('/auth/login', [AuthController::class, 'login'])->name('auth.login');

        // Signed-in tenant staff ("web" guard = tenant users)
        // EnsureUserIsActive: a deactivated account is signed out on its next request.
        Route::middleware(['auth:web', EnsureUserIsActive::class])->group(function () {
            Route::get('/auth/me', [AuthController::class, 'me'])->name('auth.me');
            Route::post('/auth/logout', [AuthController::class, 'logout'])->name('auth.logout');
            // throttle: the current password is checked, so limit guessing.
            Route::put('/auth/password', [AuthController::class, 'updatePassword'])->middleware('throttle:password-change')->name('auth.password');

            // Catalogue. apiResource = index, store, show, update, destroy routes.
            // {category} is resolved by route model binding, inside the tenant database.
            Route::apiResource('categories', CategoryController::class);
            // Registered before apiResource, or "lookup" would be taken as a {product} id.
            Route::get('/products/lookup', [ProductController::class, 'lookup'])->name('products.lookup');
            Route::apiResource('products', ProductController::class);

            // Inventory: StockService is the only code that changes stock.
            Route::get('/stock-movements', [StockController::class, 'index'])->name('stock-movements.index');
            Route::post('/products/{product}/stock-in', [StockController::class, 'stockIn'])->name('products.stock-in');
            Route::post('/products/{product}/adjustments', [StockController::class, 'adjust'])->name('products.adjust');

            // Point of sale
            Route::get('/sales', [SaleController::class, 'index'])->name('sales.index');
            Route::post('/sales', [SaleController::class, 'store'])->name('sales.store');
            Route::get('/sales/{sale}', [SaleController::class, 'show'])->name('sales.show');
            Route::post('/sales/{sale}/void', [SaleController::class, 'void'])->name('sales.void');

            Route::apiResource('customers', CustomerController::class);

            Route::get('/dashboard/summary', DashboardController::class)->name('dashboard.summary');
            Route::get('/reports/sales', [ReportController::class, 'sales'])->name('reports.sales');
            Route::get('/reports/sales/export', [ReportController::class, 'export'])->name('reports.sales.export');

            Route::get('/users', [UserController::class, 'index'])->name('users.index');
            Route::post('/users', [UserController::class, 'store'])->name('users.store');
            Route::put('/users/{user}', [UserController::class, 'update'])->name('users.update');
            Route::post('/users/{user}/reset-password', [UserController::class, 'resetPassword'])->name('users.reset-password');

            Route::get('/settings', [SettingsController::class, 'show'])->name('settings.show');
            Route::put('/settings', [SettingsController::class, 'update'])->name('settings.update');
        });
    });

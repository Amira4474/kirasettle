<?php

use App\Models\Central\Tenant;
use App\Services\Platform\TenantProvisioningService;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/*
|--------------------------------------------------------------------------
| Test case
|--------------------------------------------------------------------------
|
| Feature tests run against MySQL (kirasettle_testing, see phpunit.xml).
|
| RefreshesCentralDatabase (tests/Support), not RefreshDatabase: RefreshDatabase
| wraps each test in a transaction and rolls it back, but CREATE DATABASE (tenant
| provisioning) makes MySQL commit implicitly, which would break that rollback.
| It migrates once, then empties the central tables (DELETE) before each test.
| Tenant databases come from a migrated template (tests/Support/TemplateSchemaInstaller).
|
*/

pest()->extend(TestCase::class)
    ->use(\Tests\Support\RefreshesCentralDatabase::class)
    ->in('Feature');

/*
|--------------------------------------------------------------------------
| Tenancy helpers
|--------------------------------------------------------------------------
*/

/** Password of the first admin created by createTenant(). */
const TEST_ADMIN_PASSWORD = 'correct-horse-battery';

/** Provision a real tenant (database + migrations + first admin), as production does. */
function createTenant(string $id, ?string $name = null, string $adminEmail = 'owner@example.test'): Tenant
{
    return app(TenantProvisioningService::class)->provision(
        id: $id,
        name: $name ?? ucfirst($id).' Store',
        adminName: 'Owner',
        adminEmail: $adminEmail,
        adminPassword: TEST_ADMIN_PASSWORD,
    );
}

/**
 * Make the following requests look like they come from our SPA on $host.
 * Sanctum only starts a session (cookies, CSRF, login) when the Referer
 * matches the API's own host, exactly as a browser on that page would send.
 */
function fromSpa(string $host): \Tests\TestCase
{
    return test()->withHeaders(['Referer' => "http://{$host}/", 'Accept' => 'application/json']);
}

function tenantDatabaseExists(string $name): bool
{
    return DB::connection('mysql')
        ->table('information_schema.schemata')
        ->where('schema_name', $name)
        ->exists();
}

/**
 * Ends tenancy and drops every database created by tests (prefix tenant_test_).
 * Call before and after each tenancy test so a failed test leaves nothing behind.
 */
function resetTenancy(): void
{
    tenancy()->end();

    $prefix = config('tenancy.database.prefix');

    // Safety net: never drop the development tenants (prefix tenant_).
    if ($prefix !== 'tenant_test_') {
        throw new RuntimeException("Refusing to drop tenant databases: unexpected prefix [{$prefix}].");
    }

    $databases = DB::connection('mysql')
        ->table('information_schema.schemata')
        ->where('schema_name', 'like', 'tenant\_test\_%')
        // MySQL 8 returns information_schema columns in UPPERCASE, so alias explicitly.
        ->pluck('schema_name as name');

    foreach ($databases as $database) {
        DB::connection('mysql')->statement("DROP DATABASE `{$database}`");
    }
}

/** Sign in as a platform admin for the rest of the test (requests from the console SPA). */
function signInPlatformAdmin(): \App\Models\Central\PlatformAdmin
{
    $admin = \App\Models\Central\PlatformAdmin::factory()->create(['name' => 'Console Admin']);
    test()->actingAs($admin, 'platform');
    fromSpa('admin.localhost');

    return $admin;
}

/** Full URL of a platform console API endpoint, e.g. platformApi('/tenants'). */
function platformApi(string $path): string
{
    return 'http://admin.localhost/api/v1/platform'.$path;
}

/** Sign in as a staff member of $tenant (role admin or cashier) for the rest of the test. */
function signInTenantUser(Tenant $tenant, \App\Enums\UserRole $role = \App\Enums\UserRole::Admin): \App\Models\User
{
    $user = $tenant->run(fn () => \App\Models\User::factory()->create(['role' => $role]));
    test()->actingAs($user, 'web');
    fromSpa("{$tenant->id}.localhost");

    return $user;
}

/** Full URL of a tenant API endpoint, e.g. tenantApi('acme', '/categories'). */
function tenantApi(string $tenantId, string $path): string
{
    return "http://{$tenantId}.localhost/api/v1{$path}";
}

/** Ring up a card sale directly through CheckoutService, inside the tenant. */
function ringUp(Tenant $tenant, \App\Models\User $cashier, \App\Models\Product $product, int $quantity = 1): \App\Models\Sale
{
    return $tenant->run(fn () => app(\App\Services\CheckoutService::class)->checkout(
        $cashier, [['product_id' => $product->id, 'quantity' => $quantity]], \App\Enums\PaymentMethod::Card, null, '0', (string) \Illuminate\Support\Str::uuid(),
    ));
}

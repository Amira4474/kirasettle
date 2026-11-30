<?php

use App\Models\Central\Tenant;
use App\Services\Platform\TenantProvisioningService;
use Illuminate\Foundation\Testing\DatabaseTruncation;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/*
|--------------------------------------------------------------------------
| Test case
|--------------------------------------------------------------------------
|
| Feature tests run against MySQL (kirasettle_testing, see phpunit.xml).
|
| DatabaseTruncation, not RefreshDatabase: RefreshDatabase wraps each test in a
| transaction and rolls it back, but CREATE DATABASE (tenant provisioning)
| makes MySQL commit implicitly, which would break that rollback.
| DatabaseTruncation migrates once, then empties the central tables before
| each test.
|
*/

pest()->extend(TestCase::class)
    ->use(DatabaseTruncation::class)
    ->in('Feature');

/*
|--------------------------------------------------------------------------
| Tenancy helpers
|--------------------------------------------------------------------------
*/

/** Provision a real tenant (database + migrations), the same way production does. */
function createTenant(string $id, ?string $name = null): Tenant
{
    return app(TenantProvisioningService::class)->provision($id, $name ?? ucfirst($id).' Store');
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

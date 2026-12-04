<?php

use App\Enums\TenantStatus;
use App\Enums\UserRole;
use App\Exceptions\TenantProvisioningFailed;
use App\Models\Central\Tenant;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;

beforeEach(function () {
    resetTenancy();
    // The point of these tests is provisioning itself: run the real migrations,
    // not the fast template copy the rest of the suite uses.
    $this->useRealTenantMigrations();
});
afterEach(fn () => resetTenancy());

it('creates the tenant database, runs tenant migrations and activates the tenant', function () {
    $tenant = createTenant('acme', 'Acme Mart');

    expect($tenant->status)->toBe(TenantStatus::Active)
        ->and($tenant->name)->toBe('Acme Mart')
        ->and($tenant->domains->pluck('domain')->all())->toBe(['acme'])
        ->and($tenant->database()->getName())->toBe('tenant_test_acme')
        ->and(tenantDatabaseExists('tenant_test_acme'))->toBeTrue();

    // Tenant tables exist in the tenant database...
    expect($tenant->run(fn () => Schema::hasTable('users')))->toBeTrue();
    // ...and not in the central database.
    expect(Schema::connection('mysql')->hasTable('users'))->toBeFalse();
});

it('creates the first admin user inside the tenant database', function () {
    $tenant = createTenant('acme', adminEmail: 'owner@acme.test');

    $admin = $tenant->run(fn () => User::sole());

    expect($admin->email)->toBe('owner@acme.test')
        ->and($admin->role)->toBe(UserRole::Admin)
        ->and($admin->is_active)->toBeTrue()
        ->and(Hash::check(TEST_ADMIN_PASSWORD, $admin->password))->toBeTrue();
});

it('stores the database name so it does not depend on configuration later', function () {
    $tenant = createTenant('acme');

    expect(Tenant::find('acme')->getInternal('db_name'))->toBe('tenant_test_acme');
});

it('turns hyphens into underscores in the database name', function () {
    $tenant = createTenant('acme-mart');

    expect($tenant->database()->getName())->toBe('tenant_test_acme_mart')
        ->and(tenantDatabaseExists('tenant_test_acme_mart'))->toBeTrue();
});

it('rejects unsafe or invalid tenant ids without creating anything', function (string $id) {
    expect(fn () => createTenant($id))->toThrow(ValidationException::class);

    expect(Tenant::count())->toBe(0);
})->with([
    'uppercase' => 'Acme',
    'leading hyphen' => '-acme',
    'trailing hyphen' => 'acme-',
    'underscore' => 'acme_mart',
    'dot' => 'shop.acme',
    'sql injection attempt' => 'x`; DROP DATABASE kirasettle_testing; --',
    'reserved' => 'admin',
    'too long' => str_repeat('a', 51),
    'empty' => '',
]);

it('rejects a duplicate tenant id', function () {
    createTenant('acme');

    expect(fn () => createTenant('acme'))->toThrow(ValidationException::class);
    expect(Tenant::count())->toBe(1);
});

it('marks the tenant as failed and keeps the error when the database cannot be created', function () {
    // A leftover database with the same name makes CREATE DATABASE fail.
    DB::connection('mysql')->statement('CREATE DATABASE `tenant_test_clash`');

    expect(fn () => createTenant('clash'))->toThrow(TenantProvisioningFailed::class);

    $tenant = Tenant::find('clash');
    expect($tenant->status)->toBe(TenantStatus::Failed)
        ->and($tenant->provisioning_error)->not->toBeEmpty();
});

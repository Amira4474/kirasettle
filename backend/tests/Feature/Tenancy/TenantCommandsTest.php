<?php

use App\Enums\TenantStatus;
use App\Enums\UserRole;
use App\Models\Central\PlatformAdmin;
use App\Models\Central\Tenant;
use App\Models\User;

beforeEach(fn () => resetTenancy());
afterEach(fn () => resetTenancy());

it('creates a tenant from the command line', function () {
    $this->artisan('tenants:create', ['id' => 'acme', 'name' => 'Acme Mart', 'admin_email' => 'owner@acme.test'])
        ->expectsOutputToContain('is active')
        ->expectsOutputToContain('Admin password')
        ->assertSuccessful();

    $tenant = Tenant::find('acme');
    expect($tenant?->status)->toBe(TenantStatus::Active)
        ->and($tenant->run(fn () => User::where('email', 'owner@acme.test')->first()?->role))->toBe(UserRole::Admin);
});

it('reports validation errors and fails', function () {
    $this->artisan('tenants:create', ['id' => 'Bad_Id', 'name' => 'Bad', 'admin_email' => 'owner@bad.test'])
        ->expectsOutputToContain('lowercase letters')
        ->assertFailed();

    expect(Tenant::count())->toBe(0);
});

it('suspends and reactivates a tenant', function () {
    createTenant('acme');

    $this->artisan('tenants:set-status', ['id' => 'acme', 'status' => 'suspended'])->assertSuccessful();
    expect(Tenant::find('acme')->status)->toBe(TenantStatus::Suspended);

    $this->artisan('tenants:set-status', ['id' => 'acme', 'status' => 'active'])->assertSuccessful();
    expect(Tenant::find('acme')->status)->toBe(TenantStatus::Active);
});

it('refuses statuses other than active and suspended', function () {
    createTenant('acme');

    $this->artisan('tenants:set-status', ['id' => 'acme', 'status' => 'failed'])->assertFailed();
    expect(Tenant::find('acme')->status)->toBe(TenantStatus::Active);
});

it('adds a staff user to an existing tenant', function () {
    $tenant = createTenant('acme');

    $this->artisan('tenants:add-user', ['tenant' => 'acme', 'email' => 'siti@acme.test', 'name' => 'Siti', '--role' => 'cashier'])
        ->expectsOutputToContain('Password')
        ->assertSuccessful();

    expect($tenant->run(fn () => User::where('email', 'siti@acme.test')->first()?->role))->toBe(UserRole::Cashier);
});

it('refuses a duplicate email or an unknown role within the tenant', function () {
    createTenant('acme', adminEmail: 'owner@acme.test');

    $this->artisan('tenants:add-user', ['tenant' => 'acme', 'email' => 'owner@acme.test', 'name' => 'Dup'])->assertFailed();
    $this->artisan('tenants:add-user', ['tenant' => 'acme', 'email' => 'x@acme.test', 'name' => 'X', '--role' => 'owner'])->assertFailed();
});

it('creates a platform admin in the central database', function () {
    $this->artisan('platform:create-admin', ['email' => 'staff@kirasettle.test', 'name' => 'Staff'])
        ->expectsOutputToContain('Password')
        ->assertSuccessful();

    expect(PlatformAdmin::where('email', 'staff@kirasettle.test')->exists())->toBeTrue();
});

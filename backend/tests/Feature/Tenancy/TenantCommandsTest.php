<?php

use App\Enums\TenantStatus;
use App\Models\Central\Tenant;

beforeEach(fn () => resetTenancy());
afterEach(fn () => resetTenancy());

it('creates a tenant from the command line', function () {
    $this->artisan('tenants:create', ['id' => 'acme', 'name' => 'Acme Mart'])
        ->expectsOutputToContain('is active')
        ->assertSuccessful();

    expect(Tenant::find('acme')?->status)->toBe(TenantStatus::Active);
});

it('reports validation errors and fails', function () {
    $this->artisan('tenants:create', ['id' => 'Bad_Id', 'name' => 'Bad'])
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

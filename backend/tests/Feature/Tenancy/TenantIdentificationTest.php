<?php

use App\Enums\TenantStatus;
use App\Models\Central\Tenant;

beforeEach(fn () => resetTenancy());
afterEach(fn () => resetTenancy());

it('returns the current tenant on its subdomain', function () {
    createTenant('acme', 'Acme Mart');

    $this->getJson('http://acme.localhost/api/v1/tenant')
        ->assertOk()
        ->assertExactJson([
            'data' => ['id' => 'acme', 'name' => 'Acme Mart', 'status' => 'active', 'currency' => 'MYR', 'timezone' => 'Asia/Kuala_Lumpur'],
        ]);
});

it('never exposes internal tenant data', function () {
    createTenant('acme');

    $response = $this->getJson('http://acme.localhost/api/v1/tenant')->assertOk();

    expect(array_keys($response->json('data')))->toBe(['id', 'name', 'status', 'currency', 'timezone'])
        ->and($response->getContent())->not->toContain('tenant_test_acme');
});

it('answers tenant_not_found for hosts that are not an existing tenant', function (string $host) {
    createTenant('acme');

    $this->getJson("http://{$host}/api/v1/tenant")
        ->assertNotFound()
        ->assertJson(['code' => 'tenant_not_found']);
})->with([
    'unknown tenant' => 'nope.localhost',
    'nested subdomain' => 'shop.acme.localhost',
    'landing domain' => 'localhost',
    'platform domain' => 'admin.localhost',
    'other domain' => 'acme.example.com',
]);

it('blocks a suspended tenant with tenant_suspended', function () {
    createTenant('acme');
    Tenant::find('acme')->update(['status' => TenantStatus::Suspended]);

    $this->getJson('http://acme.localhost/api/v1/tenant')
        ->assertForbidden()
        ->assertJson(['code' => 'tenant_suspended']);
});

it('answers tenant_unavailable while a tenant is not ready', function (TenantStatus $status) {
    createTenant('acme');
    Tenant::find('acme')->update(['status' => $status]);

    $this->getJson('http://acme.localhost/api/v1/tenant')
        ->assertStatus(503)
        ->assertJson(['code' => 'tenant_unavailable']);
})->with([TenantStatus::Provisioning, TenantStatus::Failed]);

it('does not crash for a failed tenant whose database was never created', function () {
    // Simulates a provisioning failure: central records exist, the database does not.
    $tenant = Tenant::create(['id' => 'broken', 'name' => 'Broken', 'status' => TenantStatus::Failed]);
    $tenant->domains()->create(['domain' => 'broken']);

    $this->getJson('http://broken.localhost/api/v1/tenant')
        ->assertStatus(503)
        ->assertJson(['code' => 'tenant_unavailable']);
});

<?php

use App\Enums\TenantStatus;
use App\Models\Central\PlatformAdmin;
use App\Models\Central\Tenant;

beforeEach(fn () => resetTenancy());
afterEach(fn () => resetTenancy());

it('summarises tenants by status with recent tenants and activity', function () {
    signInPlatformAdmin();
    createTenant('alpha');
    createTenant('bravo');
    Tenant::find('bravo')->update(['status' => TenantStatus::Suspended]);

    $this->getJson(platformApi('/overview'))
        ->assertOk()
        ->assertJsonPath('data.tenants.total', 2)
        ->assertJsonPath('data.tenants.active', 1)
        ->assertJsonPath('data.tenants.suspended', 1)
        ->assertJsonPath('data.tenants.failed', 0)
        ->assertJsonCount(2, 'data.recent_tenants')
        ->assertJsonPath('data.recent_activity.0.action', 'tenant.created');
});

it('lists audit entries newest first, naming the admin or "system"', function () {
    $admin = signInPlatformAdmin();
    createTenant('acme'); // created outside a console request → no admin ("system")
    $this->postJson(platformApi('/tenants/acme/suspend'))->assertOk();

    $this->getJson(platformApi('/audit-logs'))
        ->assertOk()
        ->assertJsonPath('data.0.action', 'tenant.suspended')
        ->assertJsonPath('data.0.admin.name', 'Console Admin')
        ->assertJsonPath('data.0.tenant_id', 'acme');

    $this->getJson(platformApi('/audit-logs?tenant_id=nobody'))->assertJsonPath('meta.total', 0);
});

it('records platform sign-ins in the audit log', function () {
    PlatformAdmin::factory()->create(['email' => 'staff@kirasettle.test', 'password' => 'platform-password']);

    fromSpa('admin.localhost')
        ->postJson(platformApi('/auth/login'), ['email' => 'staff@kirasettle.test', 'password' => 'platform-password'])
        ->assertOk();

    $this->getJson(platformApi('/audit-logs'))->assertJsonPath('data.0.action', 'auth.login');
});

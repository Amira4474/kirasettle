<?php

use App\Enums\TenantStatus;
use App\Enums\UserRole;
use App\Models\Central\PlatformAuditLog;
use App\Models\Central\Tenant;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

beforeEach(fn () => resetTenancy());
afterEach(fn () => resetTenancy());

it('requires a signed-in platform admin', function () {
    fromSpa('admin.localhost')->getJson(platformApi('/tenants'))->assertUnauthorized();
});

it('lists tenants newest first, with search, status filter and pagination', function () {
    signInPlatformAdmin();
    createTenant('alpha', 'Alpha Mart');
    createTenant('bravo', 'Bravo Bazaar');
    Tenant::find('bravo')->update(['status' => TenantStatus::Suspended]);

    $this->getJson(platformApi('/tenants'))
        ->assertOk()
        ->assertJsonPath('meta.total', 2)
        ->assertJsonStructure(['data' => [['id', 'name', 'status', 'url', 'database', 'created_at']], 'meta' => ['current_page', 'last_page']]);

    $this->getJson(platformApi('/tenants?search=bazaar'))->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.id', 'bravo');
    $this->getJson(platformApi('/tenants?status=active'))->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.id', 'alpha');
    $this->getJson(platformApi('/tenants?status=nonsense'))->assertUnprocessable();
});

it('creates a tenant with its first admin and returns the password once', function () {
    $admin = signInPlatformAdmin();

    $response = $this->postJson(platformApi('/tenants'), [
        'id' => '  Corner-Shop ', // normalised to "corner-shop"
        'name' => 'Corner Shop',
        'admin_name' => 'Ali',
        'admin_email' => 'ali@corner.test',
    ])->assertCreated()
        ->assertJsonPath('data.id', 'corner-shop')
        ->assertJsonPath('data.status', 'active')
        ->assertJsonPath('admin.email', 'ali@corner.test');

    $password = $response->json('admin.password');
    $user = Tenant::find('corner-shop')->run(fn () => User::sole());

    expect($user->role)->toBe(UserRole::Admin)
        ->and(Hash::check($password, $user->password))->toBeTrue()
        ->and(PlatformAuditLog::where('action', 'tenant.created')->value('platform_admin_id'))->toBe($admin->id);
});

it('returns field errors for an invalid new tenant', function () {
    signInPlatformAdmin();
    createTenant('taken');

    $this->postJson(platformApi('/tenants'), ['id' => 'taken', 'name' => '', 'admin_name' => 'A', 'admin_email' => 'nope'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['id', 'name', 'admin_email']);

    $this->postJson(platformApi('/tenants'), ['id' => 'admin', 'name' => 'X', 'admin_name' => 'A', 'admin_email' => 'a@b.test'])
        ->assertJsonValidationErrors(['id' => 'reserved']);
});

it('suspends and reactivates a tenant, refusing invalid transitions', function () {
    signInPlatformAdmin();
    createTenant('acme');

    $this->postJson(platformApi('/tenants/acme/suspend'))->assertOk()->assertJsonPath('data.status', 'suspended');
    $this->postJson(platformApi('/tenants/acme/suspend'))->assertStatus(409)->assertJsonPath('code', 'tenant_action_not_allowed');

    // The shop itself is blocked immediately.
    $this->getJson('http://acme.localhost/api/v1/tenant')->assertForbidden();

    $this->postJson(platformApi('/tenants/acme/activate'))->assertOk()->assertJsonPath('data.status', 'active');

    expect(PlatformAuditLog::pluck('action')->all())->toContain('tenant.suspended', 'tenant.activated');
});

it('only deletes a suspended tenant, and only with the typed confirmation', function () {
    signInPlatformAdmin();
    createTenant('acme');

    $this->deleteJson(platformApi('/tenants/acme'), ['confirm' => 'acme'])->assertStatus(409);

    $this->postJson(platformApi('/tenants/acme/suspend'))->assertOk();
    $this->deleteJson(platformApi('/tenants/acme'), ['confirm' => 'ACME'])->assertJsonValidationErrors(['confirm']);

    $this->deleteJson(platformApi('/tenants/acme'), ['confirm' => 'acme'])->assertNoContent();

    expect(Tenant::find('acme'))->toBeNull()
        ->and(tenantDatabaseExists('tenant_test_acme'))->toBeFalse()
        ->and(PlatformAuditLog::where('action', 'tenant.deleted')->value('tenant_id'))->toBe('acme');
});

it('deletes a failed tenant that never got a database', function () {
    signInPlatformAdmin();
    $tenant = Tenant::create(['id' => 'broken', 'name' => 'Broken', 'status' => TenantStatus::Failed]);
    $tenant->domains()->create(['domain' => 'broken']);

    $this->deleteJson(platformApi('/tenants/broken'), ['confirm' => 'broken'])->assertNoContent();

    expect(Tenant::find('broken'))->toBeNull();
});

it('answers 404 for an unknown tenant', function () {
    signInPlatformAdmin();

    $this->getJson(platformApi('/tenants/ghost'))
        ->assertNotFound()
        ->assertExactJson(['message' => 'Not found.']); // no internal class names
});

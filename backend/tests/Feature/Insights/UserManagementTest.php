<?php

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;

beforeEach(fn () => resetTenancy());
afterEach(fn () => resetTenancy());

it('lets an admin create a staff account with a one-time password', function () {
    $acme = createTenant('acme');
    signInTenantUser($acme);

    $response = $this->postJson(tenantApi('acme', '/users'), ['name' => 'Siti', 'email' => 'siti@acme.test', 'role' => 'cashier'])
        ->assertCreated()
        ->assertJsonPath('data.role', 'cashier')
        ->assertJsonPath('data.is_active', true);

    $siti = $acme->run(fn () => User::where('email', 'siti@acme.test')->sole());
    expect(Hash::check($response->json('password'), $siti->password))->toBeTrue();

    $this->postJson(tenantApi('acme', '/users'), ['name' => 'Dup', 'email' => 'siti@acme.test', 'role' => 'cashier'])
        ->assertJsonValidationErrors(['email']);
});

it('changes roles and deactivates staff', function () {
    $acme = createTenant('acme');
    $siti = $acme->run(fn () => User::factory()->create(['role' => UserRole::Cashier]));
    signInTenantUser($acme);

    $this->putJson(tenantApi('acme', "/users/{$siti->id}"), ['name' => $siti->name, 'email' => $siti->email, 'role' => 'admin', 'is_active' => false])
        ->assertOk()
        ->assertJsonPath('data.role', 'admin')
        ->assertJsonPath('data.is_active', false);
});

it('stops admins from locking themselves out', function () {
    $acme = createTenant('acme');
    $me = signInTenantUser($acme);

    $this->putJson(tenantApi('acme', "/users/{$me->id}"), ['name' => $me->name, 'email' => $me->email, 'role' => 'cashier', 'is_active' => false])
        ->assertJsonValidationErrors(['role' => "can't remove your own admin access", 'is_active' => "can't deactivate your own account"]);
});

it('resets a password: the new one works and the old one no longer does', function () {
    $acme = createTenant('acme');
    $siti = $acme->run(fn () => User::factory()->create(['password' => 'old-password-123']));
    signInTenantUser($acme);

    $password = $this->postJson(tenantApi('acme', "/users/{$siti->id}/reset-password"))->assertOk()->json('data.password');

    $fresh = $acme->run(fn () => $siti->fresh());
    expect(Hash::check($password, $fresh->password))->toBeTrue()
        ->and(Hash::check('old-password-123', $fresh->password))->toBeFalse();
});

it('signs a deactivated user out on their next request', function () {
    $acme = createTenant('acme');
    $siti = $acme->run(fn () => User::factory()->create(['role' => UserRole::Cashier, 'email' => 'siti@acme.test', 'password' => 'siti-password-1']));

    fromSpa('acme.localhost')->postJson(tenantApi('acme', '/auth/login'), ['email' => 'siti@acme.test', 'password' => 'siti-password-1'])->assertOk();
    $acme->run(fn () => $siti->update(['is_active' => false])); // an admin deactivates her meanwhile
    Auth::forgetGuards();

    $this->getJson(tenantApi('acme', '/auth/me'))->assertUnauthorized()->assertJsonPath('code', 'account_deactivated');
    Auth::forgetGuards();
    $this->getJson(tenantApi('acme', '/auth/me'))->assertUnauthorized(); // and the session is gone
});

it('is for admins only', function () {
    $acme = createTenant('acme');
    $other = $acme->run(fn () => User::factory()->create());
    signInTenantUser($acme, UserRole::Cashier);

    $this->getJson(tenantApi('acme', '/users'))->assertForbidden();
    $this->postJson(tenantApi('acme', '/users'), ['name' => 'X', 'email' => 'x@acme.test', 'role' => 'admin'])->assertForbidden();
    $this->postJson(tenantApi('acme', "/users/{$other->id}/reset-password"))->assertForbidden();
});

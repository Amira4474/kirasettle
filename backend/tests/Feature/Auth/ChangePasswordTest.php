<?php

use App\Enums\UserRole;
use App\Models\Central\PlatformAdmin;
use App\Models\Central\PlatformAuditLog;
use App\Models\User;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;

/*
| A signed-in user changing their own password (tenant app and platform console).
*/

beforeEach(fn () => resetTenancy());
afterEach(fn () => resetTenancy());

it('lets a cashier change their own password and stay signed in', function () {
    $acme = createTenant('acme');
    $siti = $acme->run(fn () => User::factory()->create(['role' => UserRole::Cashier, 'email' => 'siti@acme.test', 'password' => 'given-by-admin-1']));
    fromSpa('acme.localhost')->postJson(tenantApi('acme', '/auth/login'), ['email' => 'siti@acme.test', 'password' => 'given-by-admin-1'])->assertOk();

    $this->putJson(tenantApi('acme', '/auth/password'), [
        'current_password' => 'given-by-admin-1',
        'password' => 'my-own-secret-2',
        'password_confirmation' => 'my-own-secret-2',
    ])->assertNoContent();

    expect(Hash::check('my-own-secret-2', $acme->run(fn () => $siti->fresh()->password)))->toBeTrue();

    // This session is still signed in.
    Auth::forgetGuards();
    $this->getJson(tenantApi('acme', '/auth/me'))->assertOk()->assertJsonPath('data.email', 'siti@acme.test');
});

it('signs out the other sessions of that user', function () {
    $acme = createTenant('acme');
    $acme->run(fn () => User::factory()->create(['email' => 'siti@acme.test', 'password' => 'given-by-admin-1']));
    fromSpa('acme.localhost')->postJson(tenantApi('acme', '/auth/login'), ['email' => 'siti@acme.test', 'password' => 'given-by-admin-1'])->assertOk();
    $this->getJson(tenantApi('acme', '/auth/me'))->assertOk(); // stores the password hash in this session

    // Meanwhile, on another device, the password is changed.
    $acme->run(fn () => User::where('email', 'siti@acme.test')->first()->update(['password' => 'changed-elsewhere-3']));
    Auth::forgetGuards();

    $this->getJson(tenantApi('acme', '/auth/me'))->assertUnauthorized();
});

it('rejects a wrong current password, a mismatch and a weak or unchanged password', function () {
    $acme = createTenant('acme');
    signInTenantUser($acme);

    $this->putJson(tenantApi('acme', '/auth/password'), ['current_password' => 'wrong', 'password' => 'new-secret-123', 'password_confirmation' => 'new-secret-123'])
        ->assertUnprocessable()->assertJsonValidationErrors(['current_password' => 'Your current password is incorrect.']);
    $this->putJson(tenantApi('acme', '/auth/password'), ['current_password' => TEST_ADMIN_PASSWORD, 'password' => 'new-secret-123', 'password_confirmation' => 'other-secret-123'])
        ->assertUnprocessable()->assertJsonValidationErrors(['password' => 'The two new passwords do not match.']);
    $this->putJson(tenantApi('acme', '/auth/password'), ['current_password' => TEST_ADMIN_PASSWORD, 'password' => 'short1', 'password_confirmation' => 'short1'])
        ->assertUnprocessable()->assertJsonValidationErrors('password');
    $this->putJson(tenantApi('acme', '/auth/password'), ['current_password' => TEST_ADMIN_PASSWORD, 'password' => TEST_ADMIN_PASSWORD, 'password_confirmation' => TEST_ADMIN_PASSWORD])
        ->assertUnprocessable()->assertJsonValidationErrors(['password' => 'Choose a password different from your current one.']);
});

it('requires a signed-in user and limits attempts', function () {
    $acme = createTenant('acme');
    $this->putJson(tenantApi('acme', '/auth/password'), [])->assertUnauthorized();

    signInTenantUser($acme);
    foreach (range(1, 6) as $_) {
        $this->putJson(tenantApi('acme', '/auth/password'), ['current_password' => 'guess', 'password' => 'new-secret-123', 'password_confirmation' => 'new-secret-123'])->assertUnprocessable();
    }
    $this->putJson(tenantApi('acme', '/auth/password'), ['current_password' => 'guess', 'password' => 'new-secret-123', 'password_confirmation' => 'new-secret-123'])->assertTooManyRequests();
});

it('lets a platform admin change their own password, and audits it', function () {
    $admin = PlatformAdmin::factory()->create(['email' => 'staff@kirasettle.test', 'password' => 'platform-password-1']);
    fromSpa('admin.localhost')->postJson('http://admin.localhost/api/v1/platform/auth/login', ['email' => 'staff@kirasettle.test', 'password' => 'platform-password-1'])->assertOk();

    $this->putJson('http://admin.localhost/api/v1/platform/auth/password', ['current_password' => 'platform-password-1', 'password' => 'platform-password-2', 'password_confirmation' => 'platform-password-2'])
        ->assertNoContent();

    expect(Hash::check('platform-password-2', $admin->fresh()->password))->toBeTrue()
        ->and(PlatformAuditLog::where('action', 'auth.password_changed')->where('platform_admin_id', $admin->id)->exists())->toBeTrue();
});

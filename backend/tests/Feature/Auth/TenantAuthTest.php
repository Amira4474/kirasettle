<?php

use App\Http\Requests\Auth\LoginRequest;
use App\Models\User;
use Illuminate\Support\Facades\Auth;

/*
| Sign-in for tenant staff on {tenant}.localhost (guard "web", tenant database).
*/

beforeEach(fn () => resetTenancy());
afterEach(fn () => resetTenancy());

function loginAt(string $host, string $email, string $password = TEST_ADMIN_PASSWORD)
{
    return fromSpa($host)->postJson("http://{$host}/api/v1/auth/login", compact('email', 'password'));
}

it('signs in with valid credentials and returns the user without secrets', function () {
    createTenant('acme', adminEmail: 'owner@acme.test');

    $response = loginAt('acme.localhost', 'owner@acme.test')
        ->assertOk()
        ->assertJsonPath('data.email', 'owner@acme.test')
        ->assertJsonPath('data.role', 'admin');

    // No password hash or remember token; is_active was added for user management (M11).
    expect(array_keys($response->json('data')))->toBe(['id', 'name', 'email', 'role', 'is_active']);
    expect(Auth::guard('web')->check())->toBeTrue();
});

it('keeps the user signed in through the session', function () {
    createTenant('acme', adminEmail: 'owner@acme.test');
    loginAt('acme.localhost', 'owner@acme.test')->assertOk();

    // Drop the guard's in-memory user, so the next request must load the user
    // from the session, inside the tenant database. If Sanctum's session
    // middleware ran before tenancy, this would query the central DB and fail.
    Auth::forgetGuards();

    fromSpa('acme.localhost')->getJson('http://acme.localhost/api/v1/auth/me')
        ->assertOk()
        ->assertJsonPath('data.email', 'owner@acme.test');
});

it('rejects a wrong password with a generic message', function () {
    createTenant('acme', adminEmail: 'owner@acme.test');

    loginAt('acme.localhost', 'owner@acme.test', 'wrong-password')
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['email' => 'These credentials do not match our records.']);

    expect(Auth::guard('web')->check())->toBeFalse();
});

it('rejects a deactivated user with the same generic message', function () {
    $tenant = createTenant('acme');
    $tenant->run(fn () => User::factory()->inactive()->create(['email' => 'gone@acme.test', 'password' => 'secret-password']));

    loginAt('acme.localhost', 'gone@acme.test', 'secret-password')
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['email' => 'These credentials do not match our records.']);
});

it('validates the login form', function () {
    createTenant('acme');

    fromSpa('acme.localhost')->postJson('http://acme.localhost/api/v1/auth/login', ['email' => 'not-an-email'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['email', 'password']);
});

it('locks out after too many failed attempts', function () {
    createTenant('acme', adminEmail: 'owner@acme.test');

    foreach (range(1, LoginRequest::MAX_ATTEMPTS) as $attempt) {
        loginAt('acme.localhost', 'owner@acme.test', 'wrong-password')->assertUnprocessable();
    }

    // Even the correct password is refused while locked out.
    loginAt('acme.localhost', 'owner@acme.test')
        ->assertStatus(429)
        ->assertJsonValidationErrors(['email']);
});

it('refuses to sign in without a browser session', function () {
    createTenant('acme', adminEmail: 'owner@acme.test');

    // No Referer from our SPA → Sanctum starts no session.
    $this->postJson('http://acme.localhost/api/v1/auth/login', ['email' => 'owner@acme.test', 'password' => TEST_ADMIN_PASSWORD])
        ->assertStatus(400)
        ->assertJsonPath('code', 'session_required');
});

it('answers 401 for guests on protected routes', function () {
    createTenant('acme');

    fromSpa('acme.localhost')->getJson('http://acme.localhost/api/v1/auth/me')->assertUnauthorized();
    // Even without Accept: application/json the API answers JSON, never a redirect.
    $this->get('http://acme.localhost/api/v1/auth/me')->assertUnauthorized();
});

it('signs out', function () {
    createTenant('acme', adminEmail: 'owner@acme.test');
    loginAt('acme.localhost', 'owner@acme.test')->assertOk();

    fromSpa('acme.localhost')->postJson('http://acme.localhost/api/v1/auth/logout')->assertNoContent();
    Auth::forgetGuards();

    fromSpa('acme.localhost')->getJson('http://acme.localhost/api/v1/auth/me')->assertUnauthorized();
});

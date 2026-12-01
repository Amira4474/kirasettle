<?php

use App\Models\Central\PlatformAdmin;
use Illuminate\Support\Facades\Auth;

/*
| Authentication must respect tenant and platform boundaries.
*/

beforeEach(fn () => resetTenancy());
afterEach(fn () => resetTenancy());

it("does not accept one tenant's credentials on another tenant", function () {
    createTenant('alpha', adminEmail: 'owner@alpha.test');
    createTenant('bravo', adminEmail: 'owner@bravo.test');

    fromSpa('bravo.localhost')
        ->postJson('http://bravo.localhost/api/v1/auth/login', ['email' => 'owner@alpha.test', 'password' => TEST_ADMIN_PASSWORD])
        ->assertUnprocessable();
});

it('rejects a session created on one tenant when it is presented to another', function () {
    createTenant('alpha', adminEmail: 'owner@alpha.test');
    createTenant('bravo', adminEmail: 'owner@bravo.test');

    fromSpa('alpha.localhost')
        ->postJson('http://alpha.localhost/api/v1/auth/login', ['email' => 'owner@alpha.test', 'password' => TEST_ADMIN_PASSWORD])
        ->assertOk();
    Auth::forgetGuards();

    // In tests the same session store carries over between requests, which is
    // exactly the "copied cookie" attack: alpha's session sent to bravo.
    // Without ScopeSessions this would sign in as bravo's user with alpha's user id.
    fromSpa('bravo.localhost')->getJson('http://bravo.localhost/api/v1/auth/me')->assertForbidden();
});

it('does not let a tenant user sign in to the platform console', function () {
    createTenant('acme', adminEmail: 'owner@acme.test');

    fromSpa('admin.localhost')
        ->postJson('http://admin.localhost/api/v1/platform/auth/login', ['email' => 'owner@acme.test', 'password' => TEST_ADMIN_PASSWORD])
        ->assertUnprocessable();
});

it('does not let a platform admin sign in to a tenant', function () {
    createTenant('acme');
    PlatformAdmin::factory()->create(['email' => 'staff@kirasettle.test', 'password' => 'platform-password']);

    fromSpa('acme.localhost')
        ->postJson('http://acme.localhost/api/v1/auth/login', ['email' => 'staff@kirasettle.test', 'password' => 'platform-password'])
        ->assertUnprocessable();
});

it('serves the platform API only on the platform host', function (string $host) {
    createTenant('acme');

    fromSpa($host)
        ->postJson("http://{$host}/api/v1/platform/auth/login", ['email' => 'a@b.test', 'password' => 'x'])
        ->assertNotFound();
})->with(['acme.localhost', 'localhost']);

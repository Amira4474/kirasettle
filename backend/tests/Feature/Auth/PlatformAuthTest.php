<?php

use App\Models\Central\PlatformAdmin;
use Illuminate\Support\Facades\Auth;

/*
| Sign-in for platform admins on admin.localhost (guard "platform", central database).
*/

function platformLogin(string $email, string $password)
{
    return fromSpa('admin.localhost')
        ->postJson('http://admin.localhost/api/v1/platform/auth/login', compact('email', 'password'));
}

it('signs in a platform admin', function () {
    PlatformAdmin::factory()->create(['email' => 'staff@kirasettle.test', 'password' => 'platform-password']);

    platformLogin('staff@kirasettle.test', 'platform-password')
        ->assertOk()
        ->assertJsonPath('data.email', 'staff@kirasettle.test')
        ->assertJsonPath('data.role', 'platform_admin');

    Auth::forgetGuards();

    fromSpa('admin.localhost')->getJson('http://admin.localhost/api/v1/platform/auth/me')
        ->assertOk()
        ->assertJsonPath('data.email', 'staff@kirasettle.test');
});

it('rejects wrong credentials and deactivated admins', function () {
    PlatformAdmin::factory()->create(['email' => 'staff@kirasettle.test', 'password' => 'platform-password']);
    PlatformAdmin::factory()->inactive()->create(['email' => 'former@kirasettle.test', 'password' => 'platform-password']);

    platformLogin('staff@kirasettle.test', 'wrong')->assertUnprocessable();
    platformLogin('former@kirasettle.test', 'platform-password')->assertUnprocessable();
});

it('answers 401 for guests and signs out', function () {
    PlatformAdmin::factory()->create(['email' => 'staff@kirasettle.test', 'password' => 'platform-password']);

    fromSpa('admin.localhost')->getJson('http://admin.localhost/api/v1/platform/auth/me')->assertUnauthorized();

    platformLogin('staff@kirasettle.test', 'platform-password')->assertOk();
    fromSpa('admin.localhost')->postJson('http://admin.localhost/api/v1/platform/auth/logout')->assertNoContent();
    Auth::forgetGuards();

    fromSpa('admin.localhost')->getJson('http://admin.localhost/api/v1/platform/auth/me')->assertUnauthorized();
});

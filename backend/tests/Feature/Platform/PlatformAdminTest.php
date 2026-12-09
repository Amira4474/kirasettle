<?php

use App\Models\Central\PlatformAdmin;
use App\Models\Central\PlatformAuditLog;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;

/*
| Platform admins managing each other from the console (admin.localhost).
*/

beforeEach(fn () => resetTenancy());
afterEach(fn () => resetTenancy());

/** Sign in through the real login route, so session checks run as in the browser. */
function signInThroughConsole(string $email, string $password): void
{
    fromSpa('admin.localhost')->postJson(platformApi('/auth/login'), ['email' => $email, 'password' => $password])->assertOk();
}

it('lists platform admins, active ones first, and searches them', function () {
    signInPlatformAdmin();
    PlatformAdmin::factory()->create(['name' => 'Aisyah', 'email' => 'aisyah@kirasettle.test']);
    PlatformAdmin::factory()->inactive()->create(['name' => 'Ahmad', 'email' => 'ahmad@kirasettle.test']);

    $this->getJson(platformApi('/admins'))
        ->assertOk()
        ->assertJsonPath('meta.total', 3)
        ->assertJsonPath('data.2.email', 'ahmad@kirasettle.test')
        ->assertJsonPath('data.2.is_active', false)
        ->assertJsonMissingPath('data.0.password');

    $this->getJson(platformApi('/admins?search=aisyah'))->assertJsonPath('meta.total', 1);
});

it('adds an admin with a one-time password that works for signing in', function () {
    $me = signInPlatformAdmin();

    $response = $this->postJson(platformApi('/admins'), ['name' => 'Aisyah', 'email' => 'aisyah@kirasettle.test'])
        ->assertCreated()
        ->assertJsonPath('data.is_active', true);

    $aisyah = PlatformAdmin::where('email', 'aisyah@kirasettle.test')->sole();
    expect(Hash::check($response->json('password'), $aisyah->password))->toBeTrue()
        ->and(PlatformAuditLog::where('action', 'platform_admin.created')->sole())
        ->platform_admin_id->toBe($me->id)
        ->meta->toMatchArray(['email' => 'aisyah@kirasettle.test']);

    $this->postJson(platformApi('/admins'), ['name' => 'Dup', 'email' => 'aisyah@kirasettle.test'])->assertJsonValidationErrors('email');
    $this->postJson(platformApi('/admins'), ['name' => 'X', 'email' => 'x@kirasettle.test', 'is_active' => false])->assertJsonValidationErrors('is_active');
});

it('edits, deactivates and reactivates an admin, and audits each', function () {
    signInPlatformAdmin();
    $aisyah = PlatformAdmin::factory()->create(['name' => 'Aisyah', 'email' => 'aisyah@kirasettle.test']);

    $this->putJson(platformApi("/admins/{$aisyah->id}"), ['name' => 'Aisyah Rahman', 'email' => 'aisyah@kirasettle.test', 'is_active' => true])
        ->assertOk()->assertJsonPath('data.name', 'Aisyah Rahman');
    $this->putJson(platformApi("/admins/{$aisyah->id}"), ['name' => 'Aisyah Rahman', 'email' => 'aisyah@kirasettle.test', 'is_active' => false])
        ->assertOk()->assertJsonPath('data.is_active', false);
    $this->putJson(platformApi("/admins/{$aisyah->id}"), ['name' => 'Aisyah Rahman', 'email' => 'aisyah@kirasettle.test', 'is_active' => true])
        ->assertOk();
    // Saving without changes adds nothing to the log.
    $this->putJson(platformApi("/admins/{$aisyah->id}"), ['name' => 'Aisyah Rahman', 'email' => 'aisyah@kirasettle.test', 'is_active' => true])
        ->assertOk();

    expect(PlatformAuditLog::orderBy('id')->pluck('action')->all())
        ->toBe(['platform_admin.updated', 'platform_admin.deactivated', 'platform_admin.reactivated']);
});

it('stops an admin from deactivating themselves or resetting their own password', function () {
    $me = signInPlatformAdmin();

    $this->putJson(platformApi("/admins/{$me->id}"), ['name' => $me->name, 'email' => $me->email, 'is_active' => false])
        ->assertJsonValidationErrors(['is_active' => "can't deactivate your own account"]);
    $this->postJson(platformApi("/admins/{$me->id}/reset-password"))
        ->assertJsonValidationErrors(['admin' => 'Change password']);

    expect($me->fresh()->is_active)->toBeTrue();
});

it('signs a deactivated admin out on their next request, and they cannot sign back in', function () {
    $aisyah = PlatformAdmin::factory()->create(['email' => 'aisyah@kirasettle.test', 'password' => 'aisyah-password-1']);
    signInThroughConsole('aisyah@kirasettle.test', 'aisyah-password-1');

    $aisyah->update(['is_active' => false]); // another admin deactivates her meanwhile
    Auth::forgetGuards();

    $this->getJson(platformApi('/auth/me'))->assertUnauthorized()->assertJsonPath('code', 'account_deactivated');
    Auth::forgetGuards();
    $this->getJson(platformApi('/auth/me'))->assertUnauthorized();
    $this->postJson(platformApi('/auth/login'), ['email' => 'aisyah@kirasettle.test', 'password' => 'aisyah-password-1'])->assertUnprocessable();
});

it('resets another admin\'s password with a one-time password', function () {
    $me = signInPlatformAdmin();
    $aisyah = PlatformAdmin::factory()->create(['password' => 'aisyah-password-1']);

    $password = $this->postJson(platformApi("/admins/{$aisyah->id}/reset-password"))->assertOk()->json('data.password');

    $fresh = $aisyah->fresh();
    expect(Hash::check($password, $fresh->password))->toBeTrue()
        ->and(Hash::check('aisyah-password-1', $fresh->password))->toBeFalse()
        ->and(PlatformAuditLog::where('action', 'platform_admin.password_reset')->where('platform_admin_id', $me->id)->exists())->toBeTrue();
});

it('signs an admin out of other sessions when their password changes elsewhere', function () {
    $aisyah = PlatformAdmin::factory()->create(['email' => 'aisyah@kirasettle.test', 'password' => 'aisyah-password-1']);
    signInThroughConsole('aisyah@kirasettle.test', 'aisyah-password-1');
    $this->getJson(platformApi('/auth/me'))->assertOk();

    // Meanwhile her password is reset (by another admin, or changed on another device).
    $aisyah->update(['password' => 'reset-by-someone-2']);
    Auth::forgetGuards();

    $this->getJson(platformApi('/auth/me'))->assertUnauthorized();
    Auth::forgetGuards();
    $this->getJson(platformApi('/auth/me'))->assertUnauthorized(); // the session is gone
});

it('keeps an admin signed in on the device where they changed their own password', function () {
    PlatformAdmin::factory()->create(['email' => 'aisyah@kirasettle.test', 'password' => 'aisyah-password-1']);
    signInThroughConsole('aisyah@kirasettle.test', 'aisyah-password-1');

    $this->putJson(platformApi('/auth/password'), ['current_password' => 'aisyah-password-1', 'password' => 'my-own-secret-2', 'password_confirmation' => 'my-own-secret-2'])
        ->assertNoContent();
    Auth::forgetGuards();

    $this->getJson(platformApi('/auth/me'))->assertOk()->assertJsonPath('data.email', 'aisyah@kirasettle.test');
});

it('requires a signed-in platform admin, and does not exist on tenant hosts', function () {
    $this->getJson(platformApi('/admins'))->assertUnauthorized();
    $this->postJson(platformApi('/admins'), ['name' => 'X', 'email' => 'x@kirasettle.test'])->assertUnauthorized();

    createTenant('acme');
    $this->getJson('http://acme.localhost/api/v1/platform/admins')->assertNotFound();
});

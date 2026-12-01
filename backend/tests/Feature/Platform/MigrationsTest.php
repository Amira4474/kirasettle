<?php

use App\Models\Central\PlatformAuditLog;
use App\Models\Central\TenantMigrationRun;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;

beforeEach(fn () => resetTenancy());
afterEach(fn () => resetTenancy());

const ROLE_MIGRATION = '2026_12_01_000100_add_role_and_is_active_to_users_table';

/** Name of the newest tenant migration file (changes as milestones add migrations). */
function latestTenantMigration(): string
{
    return collect(File::files(database_path('migrations/tenant')))
        ->map(fn (SplFileInfo $file) => $file->getFilenameWithoutExtension())
        ->sort()
        ->last();
}

it('reports no pending migrations for up-to-date tenants', function () {
    signInPlatformAdmin();
    createTenant('acme');

    $this->getJson(platformApi('/migrations/status'))
        ->assertOk()
        ->assertJsonPath('data.0.tenant_id', 'acme')
        ->assertJsonPath('data.0.pending', []);
});

it('shows pending migrations and runs them for a tenant', function () {
    signInPlatformAdmin();
    createTenant('acme');
    createTenant('bravo');
    // Undo the latest tenant migration in acme, as if acme was created before it existed.
    Artisan::call('tenants:rollback', ['--tenants' => ['acme'], '--step' => 1]);

    $this->getJson(platformApi('/migrations/status'))
        ->assertJsonPath('data.0.tenant_id', 'acme')
        ->assertJsonPath('data.0.pending', [latestTenantMigration()])
        ->assertJsonPath('data.1.pending', []);

    $this->postJson(platformApi('/migrations/run'), ['tenant_ids' => ['acme']])
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.status', 'succeeded');

    $this->getJson(platformApi('/migrations/status'))->assertJsonPath('data.0.pending', []);
    expect(PlatformAuditLog::where('action', 'migrations.run')->value('meta'))->toMatchArray(['tenants' => ['acme'], 'failed' => []]);
});

it('records a failed run with its output instead of stopping the others', function () {
    signInPlatformAdmin();
    $acme = createTenant('acme');
    createTenant('bravo');
    // Corrupt acme: forget that the role migration ran, while its columns still exist.
    // Running it again fails with "duplicate column".
    $acme->run(fn () => DB::table('migrations')->where('migration', ROLE_MIGRATION)->delete());

    $this->postJson(platformApi('/migrations/run'))
        ->assertOk()
        ->assertJsonCount(2, 'data');

    expect(TenantMigrationRun::where('tenant_id', 'acme')->value('status')->value)->toBe('failed')
        ->and(TenantMigrationRun::where('tenant_id', 'acme')->value('output'))->toContain('Duplicate column')
        ->and(TenantMigrationRun::where('tenant_id', 'bravo')->value('status')->value)->toBe('succeeded');

    $this->getJson(platformApi('/migrations/runs'))->assertJsonPath('meta.total', 2);
});

it('validates the tenant ids to run', function () {
    signInPlatformAdmin();

    $this->postJson(platformApi('/migrations/run'), ['tenant_ids' => ['ghost']])->assertJsonValidationErrors(['tenant_ids.0']);
});

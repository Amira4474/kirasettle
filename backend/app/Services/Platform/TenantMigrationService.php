<?php

namespace App\Services\Platform;

use App\Enums\MigrationRunStatus;
use App\Enums\TenantStatus;
use App\Models\Central\Tenant;
use App\Models\Central\TenantMigrationRun;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Migrations\Migrator;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Throwable;

/**
 * Tenant database migrations, as seen from the platform console.
 *
 * Every tenant database must end up with the same schema. New tenant
 * migrations (database/migrations/tenant) are applied to each tenant
 * separately, and each tenant's result is recorded, so a failure in one shop
 * is visible and doesn't hide the others' results.
 */
class TenantMigrationService
{
    public function __construct(
        private readonly Migrator $migrator,
        private readonly AuditLogger $audit,
    ) {}

    /** Tenants that have a database: active and suspended ones. @return Collection<int, Tenant> */
    public function migratableTenants(): Collection
    {
        return Tenant::query()
            ->whereIn('status', [TenantStatus::Active, TenantStatus::Suspended])
            ->orderBy('id')
            ->get();
    }

    /**
     * Names of tenant migrations not yet run in this tenant's database.
     *
     * @return list<string>
     */
    public function pendingMigrations(Tenant $tenant): array
    {
        return $tenant->run(function (): array {
            // Inside run() the default connection is the tenant database, so the
            // migrator's repository reads that tenant's `migrations` table.
            $files = $this->migrator->getMigrationFiles([database_path('migrations/tenant')]);
            $repository = $this->migrator->getRepository();
            $ran = $repository->repositoryExists() ? $repository->getRan() : [];

            return array_values(array_diff(array_keys($files), $ran));
        });
    }

    /** Runs pending migrations for one tenant and records the outcome. */
    public function run(Tenant $tenant): TenantMigrationRun
    {
        $run = TenantMigrationRun::create([
            'tenant_id' => $tenant->id,
            'platform_admin_id' => Auth::guard('platform')->id(),
            'status' => MigrationRunStatus::Running,
            'started_at' => now(),
        ]);

        try {
            $exitCode = Artisan::call('tenants:migrate', ['--tenants' => [$tenant->id]]);
            $status = $exitCode === 0 ? MigrationRunStatus::Succeeded : MigrationRunStatus::Failed;
            $output = Artisan::output();
        } catch (Throwable $e) {
            report($e);
            $status = MigrationRunStatus::Failed;
            $output = $e->getMessage();
        }

        $run->update([
            'status' => $status,
            'output' => Str::limit(trim($output), 10_000),
            'finished_at' => now(),
        ]);

        return $run;
    }

    /**
     * Runs migrations for the given tenants (all migratable tenants if null).
     *
     * @param  list<string>|null  $tenantIds
     * @return Collection<int, TenantMigrationRun>
     */
    public function runMany(?array $tenantIds = null): Collection
    {
        $tenants = $this->migratableTenants()
            ->when($tenantIds !== null, fn (Collection $tenants) => $tenants->whereIn('id', $tenantIds));

        $runs = new Collection($tenants->map(fn (Tenant $tenant) => $this->run($tenant))->all());

        $this->audit->record('migrations.run', null, [
            'tenants' => $tenants->pluck('id')->all(),
            'failed' => $runs->where('status', MigrationRunStatus::Failed)->pluck('tenant_id')->all(),
        ]);

        return $runs;
    }
}

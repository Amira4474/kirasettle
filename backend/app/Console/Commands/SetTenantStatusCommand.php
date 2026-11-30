<?php

namespace App\Console\Commands;

use App\Enums\TenantStatus;
use App\Models\Central\Tenant;
use Illuminate\Console\Command;

/**
 * php artisan tenants:set-status acme suspended
 *
 * Suspends or reactivates a tenant. Developer tool until the platform
 * console exists (Milestone 5), useful for trying the "suspended" screen.
 */
class SetTenantStatusCommand extends Command
{
    protected $signature = 'tenants:set-status
        {id : Tenant id (subdomain)}
        {status : "active" or "suspended"}';

    protected $description = 'Suspend or reactivate a tenant';

    public function handle(): int
    {
        $tenant = Tenant::find($this->argument('id'));
        if (! $tenant) {
            $this->components->error("Tenant [{$this->argument('id')}] not found.");

            return self::FAILURE;
        }

        // tryFrom returns null instead of throwing for an unknown value.
        $status = TenantStatus::tryFrom((string) $this->argument('status'));
        $allowed = [TenantStatus::Active, TenantStatus::Suspended];
        if (! in_array($status, $allowed, true)) {
            $this->components->error('Status must be "active" or "suspended".');

            return self::FAILURE;
        }

        // Only tenants that finished provisioning can switch between active and suspended.
        if (! in_array($tenant->status, $allowed, true)) {
            $this->components->error("Tenant [{$tenant->id}] is \"{$tenant->status->value}\" and cannot be changed this way.");

            return self::FAILURE;
        }

        $tenant->update(['status' => $status]);
        $this->components->info("Tenant [{$tenant->id}] is now \"{$status->value}\".");

        return self::SUCCESS;
    }
}

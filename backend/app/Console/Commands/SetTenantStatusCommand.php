<?php

namespace App\Console\Commands;

use App\Exceptions\TenantActionNotAllowed;
use App\Models\Central\Tenant;
use App\Services\Platform\TenantLifecycleService;
use Illuminate\Console\Command;

/**
 * php artisan tenants:set-status acme suspended
 *
 * Suspends or reactivates a tenant: the same service (and audit log entry)
 * as the platform console's buttons.
 */
class SetTenantStatusCommand extends Command
{
    protected $signature = 'tenants:set-status
        {id : Tenant id (subdomain)}
        {status : "active" or "suspended"}';

    protected $description = 'Suspend or reactivate a tenant';

    public function handle(TenantLifecycleService $lifecycle): int
    {
        $tenant = Tenant::find($this->argument('id'));
        if (! $tenant) {
            $this->components->error("Tenant [{$this->argument('id')}] not found.");

            return self::FAILURE;
        }

        try {
            match ($this->argument('status')) {
                'suspended' => $lifecycle->suspend($tenant),
                'active' => $lifecycle->activate($tenant),
                default => throw new TenantActionNotAllowed('Status must be "active" or "suspended".'),
            };
        } catch (TenantActionNotAllowed $e) {
            $this->components->error($e->getMessage());

            return self::FAILURE;
        }

        $this->components->info("Tenant [{$tenant->id}] is now \"{$tenant->status->value}\".");

        return self::SUCCESS;
    }
}

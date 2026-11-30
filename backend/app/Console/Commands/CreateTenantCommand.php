<?php

namespace App\Console\Commands;

use App\Exceptions\TenantProvisioningFailed;
use App\Services\Platform\TenantProvisioningService;
use Illuminate\Console\Command;
use Illuminate\Validation\ValidationException;

/**
 * php artisan tenants:create acme "Acme Mart"
 *
 * Developer tool until the platform console exists (Milestone 5). The command
 * only handles input/output; the work is done by TenantProvisioningService,
 * which the console will reuse.
 */
class CreateTenantCommand extends Command
{
    protected $signature = 'tenants:create
        {id : Subdomain slug, e.g. "acme" for acme.localhost}
        {name : Business name shown in the app, e.g. "Acme Mart"}';

    protected $description = 'Create a tenant with its own database and run tenant migrations';

    public function handle(TenantProvisioningService $provisioning): int
    {
        $id = (string) $this->argument('id');

        try {
            $tenant = $provisioning->provision($id, (string) $this->argument('name'));
        } catch (ValidationException $e) {
            foreach ($e->validator->errors()->all() as $message) {
                $this->components->error($message);
            }

            return self::FAILURE;
        } catch (TenantProvisioningFailed $e) {
            $this->components->error($e->getMessage());
            $this->components->warn("Tenant [{$id}] was kept with status \"failed\" so the error can be inspected.");

            return self::FAILURE;
        }

        $this->components->info("Tenant [{$tenant->id}] \"{$tenant->name}\" is active.");
        $this->components->twoColumnDetail('Database', $tenant->database()->getName());
        $this->components->twoColumnDetail('URL', "http://{$tenant->id}.".config('tenancy.base_domain'));

        return self::SUCCESS;
    }
}

<?php

namespace App\Console\Commands;

use App\Exceptions\TenantProvisioningFailed;
use App\Services\Platform\TenantProvisioningService;
use Illuminate\Console\Command;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * php artisan tenants:create acme "Acme Mart" owner@acme.test
 *
 * Developer tool until the platform console exists (Milestone 5). The command
 * only handles input/output; the work is done by TenantProvisioningService,
 * which the console will reuse.
 */
class CreateTenantCommand extends Command
{
    protected $signature = 'tenants:create
        {id : Subdomain slug, e.g. "acme" for acme.localhost}
        {name : Business name shown in the app, e.g. "Acme Mart"}
        {admin_email : Email of the shop\'s first admin user}
        {--admin-name=Administrator : Name of the first admin user}';

    protected $description = 'Create a tenant with its own database, run tenant migrations and create its first admin';

    public function handle(TenantProvisioningService $provisioning): int
    {
        $id = (string) $this->argument('id');
        // Generated, not typed: passwords on the command line end up in shell history.
        $password = Str::password(16, symbols: false);

        try {
            $tenant = $provisioning->provision(
                id: $id,
                name: (string) $this->argument('name'),
                adminName: (string) $this->option('admin-name'),
                adminEmail: (string) $this->argument('admin_email'),
                adminPassword: $password,
            );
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
        $this->components->twoColumnDetail('Admin email', (string) $this->argument('admin_email'));
        $this->components->twoColumnDetail('Admin password', $password);
        $this->components->warn('The password is shown only once. Store it now.');

        return self::SUCCESS;
    }
}

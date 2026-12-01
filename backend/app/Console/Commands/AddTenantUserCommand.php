<?php

namespace App\Console\Commands;

use App\Enums\TenantStatus;
use App\Enums\UserRole;
use App\Models\Central\Tenant;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/**
 * php artisan tenants:add-user acme cashier@acme.test "Siti Cashier" --role=cashier
 *
 * Adds a staff account to an existing shop. Developer tool until user
 * management exists in the tenant app (Milestone 11).
 */
class AddTenantUserCommand extends Command
{
    protected $signature = 'tenants:add-user
        {tenant : Tenant id (subdomain)}
        {email : Login email}
        {name : Display name}
        {--role=cashier : "admin" or "cashier"}';

    protected $description = 'Add a staff user (admin or cashier) to a tenant';

    public function handle(): int
    {
        $tenant = Tenant::find($this->argument('tenant'));

        if (! $tenant || $tenant->status === TenantStatus::Failed || $tenant->status === TenantStatus::Provisioning) {
            $this->components->error("Tenant [{$this->argument('tenant')}] not found or not provisioned.");

            return self::FAILURE;
        }

        $password = Str::password(16, symbols: false);

        // Everything inside run() happens in the tenant's database, including the
        // "unique email" validation rule.
        $errors = $tenant->run(function () use ($password) {
            $validator = Validator::make([
                'email' => $this->argument('email'),
                'name' => $this->argument('name'),
                'role' => $this->option('role'),
            ], [
                'email' => ['required', 'email', 'max:255', Rule::unique(User::class, 'email')],
                'name' => ['required', 'string', 'max:255'],
                'role' => ['required', Rule::enum(UserRole::class)],
            ]);

            if ($validator->fails()) {
                return $validator->errors()->all();
            }

            User::create([...$validator->validated(), 'password' => $password]);

            return [];
        });

        foreach ($errors as $message) {
            $this->components->error($message);
        }
        if ($errors !== []) {
            return self::FAILURE;
        }

        $this->components->info("User [{$this->argument('email')}] added to tenant [{$tenant->id}] as {$this->option('role')}.");
        $this->components->twoColumnDetail('Password', $password);
        $this->components->warn('The password is shown only once. Store it now.');

        return self::SUCCESS;
    }
}

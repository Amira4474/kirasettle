<?php

namespace App\Console\Commands;

use App\Models\Central\PlatformAdmin;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/**
 * php artisan platform:create-admin you@kirasettle.test "Your Name"
 *
 * Creates a KiraSettle platform admin (central database), who can sign in at
 * admin.localhost. There is deliberately no sign-up page for this role.
 */
class CreatePlatformAdminCommand extends Command
{
    protected $signature = 'platform:create-admin
        {email : Login email}
        {name : Display name}';

    protected $description = 'Create a platform admin for the platform console';

    public function handle(): int
    {
        $validator = Validator::make($this->arguments(), [
            'email' => ['required', 'email', 'max:255', Rule::unique(PlatformAdmin::class, 'email')],
            'name' => ['required', 'string', 'max:255'],
        ]);

        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $message) {
                $this->components->error($message);
            }

            return self::FAILURE;
        }

        $password = Str::password(16, symbols: false);

        PlatformAdmin::create([
            'email' => $this->argument('email'),
            'name' => $this->argument('name'),
            'password' => $password,
        ]);

        $this->components->info("Platform admin [{$this->argument('email')}] created.");
        $this->components->twoColumnDetail('Sign in at', 'http://'.config('tenancy.platform_domain'));
        $this->components->twoColumnDetail('Password', $password);
        $this->components->warn('The password is shown only once. Store it now.');

        return self::SUCCESS;
    }
}

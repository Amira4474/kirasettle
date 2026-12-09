<?php

namespace App\Console\Commands;

use App\Enums\TenantStatus;
use App\Enums\UserRole;
use App\Models\Central\Tenant;
use App\Models\ShopSetting;
use App\Models\User;
use App\Services\Demo\DemoDataFiller;
use Illuminate\Console\Command;
use Illuminate\Support\Str;

/**
 * php artisan kirasettle:demo-data acme [--days=60] [--staff=2]
 *
 * Fills an EXISTING shop with demo data for presentations: a full catalogue,
 * regular customers and weeks of sales (see DemoDataFiller). It only adds:
 * existing users, products, customers and sales are kept, and so are their
 * logins. New staff accounts get a random password, printed once.
 */
class DemoDataCommand extends Command
{
    protected $signature = 'kirasettle:demo-data
        {tenant : Subdomain of the shop to fill}
        {--days=60 : Days of trading to generate, ending today}
        {--staff=2 : Extra cashier accounts to add (0 for none)}';

    protected $description = 'Add a demo catalogue, customers and weeks of sales to an existing shop';

    /** [name, email local part] */
    private const STAFF = [['Nadia Hassan', 'nadia'], ['Kumar Selvam', 'kumar'], ['Chloe Tan', 'chloe']];

    public function handle(DemoDataFiller $filler): int
    {
        $tenant = Tenant::find($id = (string) $this->argument('tenant'));
        if (! $tenant) {
            $this->components->error("Tenant [{$id}] does not exist.");

            return self::FAILURE;
        }
        if ($tenant->status !== TenantStatus::Active) {
            $this->components->error("Tenant [{$id}] is {$tenant->status->value}; activate it first.");

            return self::FAILURE;
        }
        $days = (int) $this->option('days');
        if ($days < 1 || $days > 365) {
            $this->components->error('--days must be between 1 and 365.');

            return self::FAILURE;
        }

        mt_srand(2026);
        $result = $tenant->run(function () use ($filler, $id, $days) {
            if ($filler->alreadyFilled()) {
                return null;
            }
            $owner = User::where('role', UserRole::Admin)->where('is_active', true)->orderBy('id')->firstOrFail();
            $newStaff = $this->addStaff($id, min(max((int) $this->option('staff'), 0), count(self::STAFF)), $days);
            $cashiers = User::where('role', UserRole::Cashier)->where('is_active', true)->get();

            return [$newStaff, $filler->fill($owner, $cashiers, $days, ShopSetting::current()->timezone)];
        });

        if ($result === null) {
            $this->components->error("Shop [{$id}] already has demo data. Nothing was added.");

            return self::FAILURE;
        }

        [$newStaff, $summary] = $result;
        $this->components->info("Demo data added to [{$id}].");
        foreach ($summary as $label => $value) {
            $this->components->twoColumnDetail($label, (string) $value);
        }
        foreach ($newStaff as $email => $password) {
            $this->components->twoColumnDetail("New cashier: {$email}", $password);
        }
        if ($newStaff !== []) {
            $this->components->warn('Passwords are shown only once.');
        }

        return self::SUCCESS;
    }

    /** @return array<string, string> email => password, for the accounts created */
    private function addStaff(string $id, int $count, int $days): array
    {
        // Dated before the first demo sale: they were on the team all along.
        $joined = now()->subDays($days + 1);
        $created = [];
        foreach (array_slice(self::STAFF, 0, $count) as [$name, $local]) {
            $email = "{$local}@{$id}.test";
            if (! User::where('email', $email)->exists()) {
                $created[$email] = $password = Str::password(16, symbols: false);
                $user = User::create(['name' => $name, 'email' => $email, 'password' => $password, 'role' => UserRole::Cashier]);
                $user->forceFill(['created_at' => $joined, 'updated_at' => $joined])->saveQuietly();
            }
        }

        return $created;
    }
}

<?php

namespace App\Console\Commands;

use App\Enums\TenantStatus;
use App\Enums\UserRole;
use App\Models\Central\Tenant;
use App\Models\ShopSetting;
use App\Models\User;
use App\Services\Demo\DemoDataFiller;
use App\Services\Platform\TenantLifecycleService;
use App\Services\Platform\TenantProvisioningService;
use Illuminate\Console\Command;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * php artisan kirasettle:demo [--id=demo] [--days=60] [--fresh]
 *
 * Creates a ready-to-explore shop: catalogue, stock, staff, customers and
 * weeks of sales, filled by DemoDataFiller through the real services. A fixed
 * random seed makes every run on the same day identical. To fill a shop that
 * already exists, use kirasettle:demo-data.
 */
class DemoShopCommand extends Command
{
    protected $signature = 'kirasettle:demo
        {--id=demo : Subdomain of the demo shop}
        {--days=60 : Days of trading to generate, ending today}
        {--fresh : Delete the shop first if it already exists}';

    protected $description = 'Create a demo shop with products, stock, customers and weeks of sales';

    public function handle(TenantProvisioningService $provisioning, TenantLifecycleService $lifecycle): int
    {
        $id = (string) $this->option('id');
        mt_srand(2026); // same demo every run

        if ($existing = Tenant::find($id)) {
            if (! $this->option('fresh')) {
                $this->components->error("Tenant [{$id}] already exists. Use --fresh to recreate it.");

                return self::FAILURE;
            }
            if ($existing->status === TenantStatus::Active) {
                $lifecycle->suspend($existing);
            }
            $lifecycle->delete($existing->fresh());
            $this->components->info("Deleted the existing [{$id}] shop.");
        }

        $ownerPassword = Str::password(16, symbols: false);
        $cashierPassword = Str::password(16, symbols: false);

        try {
            $tenant = $provisioning->provision($id, 'KiraSettle Demo Mart', 'Demo Owner', "owner@{$id}.test", $ownerPassword);
        } catch (ValidationException $e) {
            $this->components->error(implode(' ', $e->validator->errors()->all()));

            return self::FAILURE;
        }

        $summary = $tenant->run(fn () => $this->fillShop($id, $cashierPassword));

        $this->components->info('Demo shop ready.');
        $this->components->twoColumnDetail('URL', "http://{$id}.".config('tenancy.base_domain'));
        $this->components->twoColumnDetail("Owner (admin): owner@{$id}.test", $ownerPassword);
        $this->components->twoColumnDetail("Cashier: cashier@{$id}.test", $cashierPassword);
        foreach ($summary as $label => $value) {
            $this->components->twoColumnDetail($label, (string) $value);
        }
        $this->components->warn('Passwords are shown only once.');

        return self::SUCCESS;
    }

    /** @return array<string, int> */
    private function fillShop(string $id, string $cashierPassword): array
    {
        $owner = User::where('role', UserRole::Admin)->firstOrFail();
        $cashier = User::create(['name' => 'Siti Cashier', 'email' => "cashier@{$id}.test", 'password' => $cashierPassword, 'role' => UserRole::Cashier]);

        ShopSetting::current()->update([
            'receipt_header' => "No. 12, Jalan Telawi 3, Bangsar\n59100 Kuala Lumpur · 03-2201 1234",
            'receipt_footer' => 'Thank you! Please come again.',
        ]);

        return app(DemoDataFiller::class)->fill($owner, collect([$cashier]), (int) $this->option('days'), ShopSetting::current()->timezone);
    }
}

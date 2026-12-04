<?php

namespace App\Console\Commands;

use App\Enums\PaymentMethod;
use App\Enums\TenantStatus;
use App\Enums\UserRole;
use App\Models\Category;
use App\Models\Central\Tenant;
use App\Models\Customer;
use App\Models\Product;
use App\Models\ShopSetting;
use App\Models\User;
use App\Services\CheckoutService;
use App\Services\Platform\TenantLifecycleService;
use App\Services\Platform\TenantProvisioningService;
use App\Services\SaleVoidService;
use App\Services\StockService;
use Illuminate\Console\Command;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * php artisan kirasettle:demo [--id=demo] [--fresh]
 *
 * Creates a ready-to-explore shop: catalogue, stock, staff, customers and three
 * weeks of sales. Everything goes through the real services (provisioning,
 * StockService, CheckoutService, SaleVoidService), so the demo data obeys the
 * same rules as real data: ledgers balance, receipts are numbered per day,
 * stock never goes negative. A fixed random seed makes every run identical.
 */
class DemoShopCommand extends Command
{
    protected $signature = 'kirasettle:demo
        {--id=demo : Subdomain of the demo shop}
        {--fresh : Delete the shop first if it already exists}';

    protected $description = 'Create a demo shop with products, stock, customers and three weeks of sales';

    /** [category, name, sku, price, cost, opening stock, reorder level] */
    private const PRODUCTS = [
        ['Beverages', 'Teh Tarik 250ml', 'BEV-TEH-250', '2.50', '1.10', 120, 24],
        ['Beverages', 'Kopi O 250ml', 'BEV-KOPI-250', '2.30', '0.95', 110, 24],
        ['Beverages', 'Mineral Water 500ml', 'BEV-WATER-500', '1.20', '0.45', 200, 48],
        ['Beverages', 'Cola 330ml', 'BEV-COLA-330', '2.80', '1.30', 90, 24],
        ['Beverages', 'Iced Lemon Tea 450ml', 'BEV-LEMON-450', '3.20', '1.50', 70, 18],
        ['Snacks', 'Kerepek Pisang 150g', 'SNK-PISANG-150', '4.50', '2.20', 60, 12],
        ['Snacks', 'Potato Chips Original 75g', 'SNK-CHIPS-75', '3.90', '1.85', 80, 15],
        ['Snacks', 'Roasted Peanuts 200g', 'SNK-PEANUT-200', '5.20', '2.60', 45, 10],
        ['Snacks', 'Chocolate Wafer', 'SNK-WAFER', '1.80', '0.75', 150, 30],
        ['Bakery', 'Roti Gardenia Classic', 'BKR-ROTI-CLS', '4.20', '3.10', 40, 10],
        ['Bakery', 'Kaya Bun', 'BKR-KAYA-BUN', '2.20', '1.00', 35, 12],
        ['Bakery', 'Curry Puff', 'BKR-CURRY-PUFF', '1.80', '0.70', 50, 15],
        ['Household', 'Dishwashing Liquid 900ml', 'HH-DISH-900', '7.90', '4.80', 25, 6],
        ['Household', 'Tissue Box 4-pack', 'HH-TISSUE-4', '9.90', '6.20', 30, 8],
        ['Household', 'Garbage Bags 30pcs', 'HH-BAGS-30', '5.50', '3.10', 8, 6],
        ['Personal care', 'Toothpaste 160g', 'PC-PASTE-160', '6.90', '3.90', 28, 8],
        ['Personal care', 'Shampoo 340ml', 'PC-SHAMPOO-340', '14.90', '8.70', 15, 5],
        ['Personal care', 'Hand Sanitiser 100ml', 'PC-SANI-100', '4.90', '2.10', 6, 8],
    ];

    private const CUSTOMERS = [
        ['Nur Aisyah', '012-345 6789'], ['Tan Wei Ming', '016-221 8834'], ['Priya Nair', '019-776 1203'],
        ['Ahmad Faiz', '013-908 4415'], ['Lim Mei Ling', '017-554 2290'], ['Siti Rahmah', '011-2340 9876'],
    ];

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

    /** @return array<string, int|string> */
    private function fillShop(string $id, string $cashierPassword): array
    {
        $stock = app(StockService::class);
        $checkout = app(CheckoutService::class);
        $owner = User::where('role', UserRole::Admin)->firstOrFail();
        $cashier = User::create(['name' => 'Siti Cashier', 'email' => "cashier@{$id}.test", 'password' => $cashierPassword, 'role' => UserRole::Cashier]);

        ShopSetting::current()->update([
            'receipt_header' => "No. 12, Jalan Telawi 3, Bangsar\n59100 Kuala Lumpur · 03-2201 1234",
            'receipt_footer' => 'Thank you! Please come again.',
        ]);

        // Today's date, taken BEFORE the clock is frozen below: every later
        // now() would return the frozen time, not the real one.
        $today = now(ShopSetting::current()->timezone)->startOfDay();

        // Catalogue and opening stock (each a recorded stock-in movement), dated three weeks ago.
        Carbon::setTestNow($today->copy()->subDays(21)->setTime(8, 0));
        $products = collect(self::PRODUCTS)->map(function (array $row) use ($stock, $owner) {
            [$categoryName, $name, $sku, $price, $cost, $opening, $reorder] = $row;
            // Enough stock for three weeks of sales, except the items deliberately
            // left nearly out (opening stock below twice the reorder level).
            $opening = $opening >= 2 * $reorder ? $opening * 2 : $opening;
            $category = Category::firstOrCreate(['name' => $categoryName]);
            $product = Product::create(['category_id' => $category->id, 'name' => $name, 'sku' => $sku, 'price' => $price, 'cost' => $cost, 'reorder_level' => $reorder, 'is_active' => true]);
            $stock->stockIn($product, $opening, $owner, 'Opening stock');

            return $product;
        });
        $customers = collect(self::CUSTOMERS)->map(fn (array $c) => Customer::create(['name' => $c[0], 'phone' => $c[1]]));

        // Three weeks of trading: busier on weekends, 1–4 lines per sale.
        $sales = collect();
        for ($day = 20; $day >= 0; $day--) {
            $date = $today->copy()->subDays($day);
            $count = mt_rand(4, 9) + ($date->isWeekend() ? 4 : 0);

            for ($i = 0; $i < $count; $i++) {
                Carbon::setTestNow($date->copy()->setTime(mt_rand(8, 21), mt_rand(0, 59)));
                $lines = collect(range(1, mt_rand(1, 4)))
                    ->map(fn () => $products->random())
                    ->unique('id')
                    ->filter(fn (Product $p) => $p->fresh()->stock_quantity >= 3)
                    ->map(fn (Product $p) => ['product_id' => $p->id, 'quantity' => mt_rand(1, 3)])
                    ->values()->all();
                if ($lines === []) {
                    continue;
                }

                $isCash = mt_rand(1, 10) <= 6;
                $sale = $checkout->checkout(
                    cashier: mt_rand(1, 4) === 1 ? $owner : $cashier,
                    items: $lines,
                    paymentMethod: $isCash ? PaymentMethod::Cash : PaymentMethod::Card,
                    amountTendered: $isCash ? '100' : null,
                    discount: mt_rand(1, 12) === 1 ? '0.50' : '0',
                    idempotencyKey: (string) Str::uuid(),
                    customerId: mt_rand(1, 3) === 1 ? $customers->random()->id : null,
                );
                $sales->push($sale);
            }
        }

        // One mistake corrected: a voided sale, with its stock returned.
        Carbon::setTestNow(now()->addMinutes(5));
        app(SaleVoidService::class)->void($sales[count($sales) - 3], $owner, 'Customer changed their mind');
        Carbon::setTestNow();

        return [
            'Products' => $products->count(),
            'Customers' => $customers->count(),
            'Sales' => $sales->count(),
            'Low on stock' => Product::whereColumn('stock_quantity', '<=', 'reorder_level')->count(),
        ];
    }
}

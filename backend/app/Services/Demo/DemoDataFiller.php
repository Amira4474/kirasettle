<?php

namespace App\Services\Demo;

use App\Enums\PaymentMethod;
use App\Models\Category;
use App\Models\Customer;
use App\Models\Product;
use App\Models\Sale;
use App\Models\StockMovement;
use App\Models\User;
use App\Services\CheckoutService;
use App\Services\SaleVoidService;
use App\Services\StockService;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

/**
 * Fills the CURRENT tenant with a realistic minimart: a full catalogue,
 * regular customers, and weeks of trading with supplier deliveries,
 * stock corrections and the odd voided sale.
 *
 * Everything goes through the real services (StockService, CheckoutService,
 * SaleVoidService) with the clock moved forward step by step, so the data
 * obeys the same rules as real data: every ledger balances, receipts are
 * numbered per day in time order, and stock never goes negative.
 *
 * It only ADDS. Products whose SKU already exists are reused, existing
 * customers and users are left alone, and days that already have sales are
 * skipped so receipt numbers stay in time order. Call mt_srand() first for a
 * repeatable result. Use from inside $tenant->run().
 */
class DemoDataFiller
{
    /** Every barcode it creates starts with this: marks a filled shop. */
    private const BARCODE_PREFIX = '95577';

    /** Category => description. */
    private const CATEGORIES = [
        'Drinks' => 'Soft drinks, water, juices and canned drinks',
        'Coffee & Tea' => 'Ready-to-drink and instant coffee, tea and malted drinks',
        'Snacks' => 'Chips, biscuits, nuts, sweets and local kerepek',
        'Bakery' => 'Bread, buns and pastries delivered fresh every morning',
        'Dairy & Chilled' => 'Milk, yoghurt, eggs and other chilled goods',
        'Groceries' => 'Rice, cooking oil, sugar, flour and kitchen staples',
        'Instant Food' => 'Instant noodles, canned food and quick meals',
        'Frozen' => 'Frozen nuggets, sausages, ice cream and parathas',
        'Household' => 'Cleaning supplies, tissue and everyday household items',
        'Personal Care' => 'Toiletries, oral care and hygiene products',
    ];

    /**
     * [category, name, sku, price, cost, reorder level, popularity 1–10, description].
     * Popularity weights how often an item lands in a basket.
     */
    private const PRODUCTS = [
        ['Drinks', 'Mineral Water 500ml', 'BEV-WATER-500', '1.50', '0.40', 24, 10, null],
        ['Drinks', 'Mineral Water 1.5L', 'BEV-WATER-1500', '2.60', '0.95', 12, 6, null],
        ['Drinks', 'Cola 330ml', 'BEV-COLA-330', '3.20', '1.10', 12, 8, 'Chilled can'],
        ['Drinks', 'Orange Soda 325ml', 'BEV-ORANGE-325', '2.80', '1.20', 12, 5, null],
        ['Drinks', 'Isotonic Drink 500ml', 'BEV-ISO-500', '3.50', '1.70', 12, 6, null],
        ['Drinks', 'Soya Bean Drink 300ml', 'BEV-SOYA-300', '2.40', '1.05', 12, 6, null],
        ['Drinks', 'Chrysanthemum Tea 300ml', 'BEV-CHRYS-300', '2.20', '0.95', 12, 5, null],
        ['Drinks', 'Orange Juice 1L', 'BEV-OJ-1000', '7.90', '4.60', 6, 3, '100% juice, no added sugar'],
        ['Drinks', 'Sparkling Grape 320ml', 'BEV-GRAPE-320', '3.00', '1.35', 12, 4, null],
        ['Coffee & Tea', 'Teh Tarik Can 240ml', 'CT-TEHTARIK-240', '2.50', '1.10', 18, 9, null],
        ['Coffee & Tea', 'Kopi O Can 240ml', 'CT-KOPIO-240', '2.30', '0.95', 18, 8, null],
        ['Coffee & Tea', 'White Coffee 3-in-1 (15 sachets)', 'CT-WHITE-15', '14.90', '9.80', 6, 4, null],
        ['Coffee & Tea', 'Malted Chocolate Drink 1kg', 'CT-MALT-1KG', '21.90', '15.40', 4, 3, null],
        ['Coffee & Tea', 'Black Tea Bags (100s)', 'CT-TEABAG-100', '9.50', '6.10', 5, 3, null],
        ['Coffee & Tea', 'Iced Lemon Tea 450ml', 'CT-LEMON-450', '3.20', '1.50', 12, 7, null],
        ['Coffee & Tea', 'Ground Coffee Kampung 200g', 'CT-KOPI-200', '8.90', '5.40', 4, 2, 'Traditional roast with sugar and margarine'],
        ['Snacks', 'Kerepek Pisang 150g', 'SNK-PISANG-150', '4.50', '2.20', 10, 6, 'Banana chips, made in Johor'],
        ['Snacks', 'Potato Chips Original 75g', 'SNK-CHIPS-75', '3.90', '1.85', 12, 7, null],
        ['Snacks', 'Prawn Crackers 60g', 'SNK-PRAWN-60', '2.90', '1.30', 12, 5, null],
        ['Snacks', 'Roasted Peanuts 200g', 'SNK-PEANUT-200', '5.20', '2.60', 8, 3, null],
        ['Snacks', 'Chocolate Wafer', 'SNK-WAFER', '1.80', '0.75', 24, 8, null],
        ['Snacks', 'Cream Crackers 400g', 'SNK-CRACKER-400', '6.50', '4.10', 8, 4, null],
        ['Snacks', 'Milk Chocolate Bar 100g', 'SNK-CHOC-100', '5.90', '3.40', 10, 5, null],
        ['Snacks', 'Peppermint Sweets', 'SNK-MINT', '1.50', '0.60', 20, 5, null],
        ['Snacks', 'Kacang Putih 100g', 'SNK-KPUTIH-100', '3.00', '1.40', 8, 3, null],
        ['Bakery', 'White Bread Loaf 400g', 'BKR-WHITE-400', '4.20', '3.10', 10, 8, 'Delivered every morning'],
        ['Bakery', 'Wholemeal Bread 400g', 'BKR-WHOLE-400', '4.90', '3.60', 6, 4, null],
        ['Bakery', 'Kaya Bun', 'BKR-KAYA-BUN', '2.20', '1.00', 12, 7, null],
        ['Bakery', 'Curry Puff', 'BKR-CURRY-PUFF', '1.80', '0.70', 15, 8, 'Potato and chicken filling'],
        ['Bakery', 'Butter Croissant', 'BKR-CROISSANT', '3.50', '1.60', 8, 4, null],
        ['Bakery', 'Chocolate Muffin', 'BKR-MUFFIN-CHOC', '3.20', '1.40', 8, 4, null],
        ['Dairy & Chilled', 'Fresh Milk 1L', 'DC-MILK-1L', '7.20', '5.10', 8, 7, null],
        ['Dairy & Chilled', 'Chocolate Milk 200ml', 'DC-CHOCMILK-200', '2.10', '1.05', 18, 6, null],
        ['Dairy & Chilled', 'Grade A Eggs (10s)', 'DC-EGGS-10', '5.90', '4.40', 8, 7, null],
        ['Dairy & Chilled', 'Strawberry Yoghurt 130g', 'DC-YOG-STRAW', '2.70', '1.50', 10, 4, null],
        ['Dairy & Chilled', 'Cultured Milk Drink (5 bottles)', 'DC-CULTURED-5', '5.50', '3.70', 6, 4, null],
        ['Dairy & Chilled', 'Salted Butter 227g', 'DC-BUTTER-227', '11.90', '8.30', 4, 2, null],
        ['Dairy & Chilled', 'Cheddar Cheese Slices (12s)', 'DC-CHEESE-12', '9.80', '6.70', 4, 3, null],
        ['Groceries', 'Local White Rice 5kg', 'GRC-RICE-5KG', '26.00', '21.50', 4, 4, null],
        ['Groceries', 'Basmati Rice 1kg', 'GRC-BASMATI-1KG', '9.90', '6.80', 4, 2, null],
        ['Groceries', 'Cooking Oil 2kg', 'GRC-OIL-2KG', '13.50', '10.90', 5, 4, null],
        ['Groceries', 'Coarse Sugar 1kg', 'GRC-SUGAR-1KG', '3.10', '2.55', 10, 5, null],
        ['Groceries', 'Wheat Flour 1kg', 'GRC-FLOUR-1KG', '2.90', '2.10', 8, 3, null],
        ['Groceries', 'Fine Salt 500g', 'GRC-SALT-500', '1.20', '0.65', 6, 2, null],
        ['Groceries', 'Soy Sauce 640ml', 'GRC-SOY-640', '5.60', '3.70', 5, 3, null],
        ['Groceries', 'Chilli Sauce 340g', 'GRC-CHILLI-340', '4.30', '2.60', 6, 3, null],
        ['Groceries', 'Sweetened Condensed Milk 500g', 'GRC-CONDENSED-500', '4.80', '3.40', 8, 4, null],
        ['Groceries', 'Coconut Milk 200ml', 'GRC-SANTAN-200', '2.60', '1.50', 8, 3, null],
        ['Groceries', 'Sardines in Tomato Sauce 425g', 'GRC-SARDINE-425', '6.90', '4.70', 6, 3, null],
        ['Instant Food', 'Instant Noodles Curry (5-pack)', 'INS-NOODLE-CURRY-5', '5.40', '3.80', 10, 8, null],
        ['Instant Food', 'Instant Noodles Chicken (5-pack)', 'INS-NOODLE-CHKN-5', '5.20', '3.70', 10, 7, null],
        ['Instant Food', 'Cup Noodles Tom Yam', 'INS-CUP-TOMYAM', '2.90', '1.60', 18, 8, null],
        ['Instant Food', 'Baked Beans 425g', 'INS-BEANS-425', '4.20', '2.70', 6, 2, null],
        ['Instant Food', 'Instant Oats 800g', 'INS-OATS-800', '9.50', '6.40', 4, 2, null],
        ['Instant Food', 'Canned Tuna Chunks 185g', 'INS-TUNA-185', '6.20', '4.10', 6, 3, null],
        ['Frozen', 'Chicken Nuggets 850g', 'FRZ-NUGGET-850', '17.90', '12.60', 4, 3, null],
        ['Frozen', 'Chicken Frankfurters 500g', 'FRZ-FRANK-500', '9.90', '6.80', 5, 4, null],
        ['Frozen', 'Roti Paratha (5s)', 'FRZ-PARATHA-5', '6.80', '4.50', 5, 4, null],
        ['Frozen', 'Vanilla Ice Cream 1.5L', 'FRZ-ICECREAM-1500', '15.90', '10.70', 3, 2, null],
        ['Frozen', 'Ice Cream Cone Chocolate', 'FRZ-CONE-CHOC', '3.50', '1.70', 12, 6, null],
        ['Frozen', 'Fish Balls 500g', 'FRZ-FISHBALL-500', '8.50', '5.70', 4, 2, null],
        ['Household', 'Dishwashing Liquid 900ml', 'HH-DISH-900', '7.90', '4.80', 6, 4, null],
        ['Household', 'Tissue Box 4-pack', 'HH-TISSUE-4', '9.90', '6.20', 8, 5, null],
        ['Household', 'Toilet Rolls (10 rolls)', 'HH-TOILET-10', '15.90', '11.20', 5, 4, null],
        ['Household', 'Garbage Bags 30pcs', 'HH-BAGS-30', '5.50', '3.10', 6, 3, null],
        ['Household', 'Laundry Detergent 2kg', 'HH-LAUNDRY-2KG', '18.90', '13.40', 4, 3, null],
        ['Household', 'Floor Cleaner 2L', 'HH-FLOOR-2L', '11.50', '7.60', 3, 2, null],
        ['Household', 'AA Batteries (4s)', 'HH-AA-4', '8.90', '5.20', 6, 2, null],
        ['Household', 'Mosquito Coils (10s)', 'HH-COIL-10', '4.90', '2.80', 6, 2, null],
        ['Personal Care', 'Toothpaste 160g', 'PC-PASTE-160', '6.90', '3.90', 8, 4, null],
        ['Personal Care', 'Toothbrush Soft (2s)', 'PC-BRUSH-2', '5.90', '3.10', 6, 2, null],
        ['Personal Care', 'Shampoo 340ml', 'PC-SHAMPOO-340', '14.90', '8.70', 5, 2, null],
        ['Personal Care', 'Shower Gel 500ml', 'PC-SHOWER-500', '12.90', '7.80', 5, 2, null],
        ['Personal Care', 'Hand Sanitiser 100ml', 'PC-SANI-100', '4.90', '2.10', 8, 3, null],
        ['Personal Care', 'Face Masks 3-ply (50s)', 'PC-MASK-50', '9.90', '5.50', 5, 3, null],
        ['Personal Care', 'Wet Wipes (80s)', 'PC-WIPES-80', '6.50', '3.80', 6, 3, null],
    ];

    /**
     * Fast sellers that are not restocked in the last RUN_DOWN_DAYS, so the
     * shop has real low-stock alerts: SKU => units that are left on the shelf
     * (sales stop taking them), so each ends low but not sold out.
     */
    private const LEFT_RUNNING_LOW = ['BKR-CURRY-PUFF' => 6, 'BKR-WHITE-400' => 3, 'DC-EGGS-10' => 4, 'CT-LEMON-450' => 5, 'INS-CUP-TOMYAM' => 7];

    private const RUN_DOWN_DAYS = 14;

    /** [name, phone, email, notes] */
    private const CUSTOMERS = [
        ['Nur Aisyah', '012-345 6789', null, null],
        ['Tan Wei Ming', '016-221 8834', 'weiming.tan@example.com', null],
        ['Priya Nair', '019-776 1203', null, 'Prefers card payment'],
        ['Ahmad Faiz bin Rahman', '013-908 4415', null, null],
        ['Lim Mei Ling', '017-554 2290', 'meiling.lim@example.com', null],
        ['Siti Rahmah', '011-2340 9876', null, 'Orders bread for the surau every Friday'],
        ['Muhammad Hafiz', '012-667 0921', null, null],
        ['Chong Kah Wai', '016-439 7782', null, null],
        ['Kavitha Subramaniam', '014-302 5567', 'kavitha.s@example.com', null],
        ['Nurul Izzah', '019-218 4433', null, null],
        ['Wong Jia Hui', '012-889 1450', null, null],
        ['Mohd Azlan', '017-330 2198', null, 'Runs the stall next door; bulk rice and oil'],
        ['Rajesh Kumar', '011-1098 7623', null, null],
        ['Farah Nadia', '013-776 5501', 'farah.nadia@example.com', null],
        ['Goh Boon Keat', '016-905 3348', null, null],
        ['Aminah Yusof', '019-441 6620', null, null],
        ['Lee Chee Keong', '012-554 9083', null, null],
        ['Deepa Raman', '014-887 2016', null, null],
        ['Hakim Zulkifli', '017-662 4479', null, null],
        ['Ng Siew Lan', '012-301 7754', 'siewlan.ng@example.com', 'Weekly groceries on Saturday'],
        ['Zainab Ismail', '013-224 9087', null, null],
        ['Arjun Pillai', '011-2765 3310', null, null],
        ['Yap Sook Fun', '016-771 0645', null, null],
        ['Khairul Anuar', '019-552 8812', null, null],
        ['Teoh Kar Mun', '012-938 6627', null, null],
        ['Haslinda Omar', '017-415 3390', null, null],
    ];

    /** Shoppers per hour of day (07:00–22:00): breakfast, lunch and after-work peaks. */
    private const HOUR_WEIGHTS = [7 => 5, 8 => 8, 9 => 5, 10 => 3, 11 => 4, 12 => 7, 13 => 6, 14 => 3, 15 => 3, 16 => 4, 17 => 7, 18 => 8, 19 => 7, 20 => 5, 21 => 3];

    private const VOID_REASONS = ['Customer changed their mind', 'Wrong item scanned', 'Charged twice by mistake', 'Customer forgot their wallet'];

    public function __construct(
        private readonly StockService $stock,
        private readonly CheckoutService $checkout,
        private readonly SaleVoidService $voids,
    ) {}

    /** True if this shop has already been filled. */
    public function alreadyFilled(): bool
    {
        return Product::withTrashed()->where('barcode', 'like', self::BARCODE_PREFIX.'%')->exists();
    }

    /**
     * @param  Collection<int, User>  $cashiers  who rings up most sales (the owner rings up some too)
     * @param  int  $days  how many days of trading, ending today
     * @return array<string, int> what was added
     */
    public function fill(User $owner, Collection $cashiers, int $days, string $timezone): array
    {
        // Real "now", taken BEFORE the clock is frozen: every later now() returns the frozen time.
        $realNow = now($timezone);
        $today = $realNow->copy()->startOfDay();
        $start = $today->copy()->subDays($days - 1);
        $before = ['products' => Product::count(), 'customers' => Customer::count(), 'sales' => Sale::count()];
        $daysWithSales = Sale::query()->pluck('created_at')
            ->map(fn ($at) => Carbon::parse($at)->setTimezone($timezone)->toDateString())->unique()->flip();

        try {
            // 1. Catalogue and customers, the morning before trading starts.
            Carbon::setTestNow($start->copy()->subDay()->setTime(9, 0));
            $categories = collect(self::CATEGORIES)->map(function (string $description, string $name) {
                $category = Category::firstOrCreate(['name' => $name], ['description' => $description]);
                if (! $category->description) {
                    $category->update(['description' => $description]);
                }

                return $category;
            });
            $products = $this->addProducts($categories, $owner, $start);
            $this->addCustomers();
            $customers = Customer::all();

            // 2. Trading, day by day.
            $sellers = $cashiers->values();
            $voided = 0;
            for ($date = $start->copy(); $date->lte($today); $date->addDay()) {
                if ($daysWithSales->has($date->toDateString())) {
                    continue; // receipts already issued that day: keep them in time order
                }
                $daysLeft = $today->diffInDays($date, true);

                $this->morningDelivery($date, $products, $owner, $daysLeft);
                if (mt_rand(1, 6) === 1) {
                    $this->stockCorrection($date, $products, $owner);
                }

                $progress = $start->diffInDays($date, true) / max(1, $days - 1);
                $base = mt_rand(16, 24) + ($date->isFriday() ? 4 : 0) + ($date->isWeekend() ? 10 : 0);
                $count = (int) round($base * (0.85 + 0.3 * $progress)); // business picking up

                $times = collect(range(1, $count))
                    ->map(fn () => $date->copy()->setTime($this->weightedPick(self::HOUR_WEIGHTS), mt_rand(0, 59), mt_rand(0, 59)))
                    ->filter(fn (Carbon $at) => $at->lt($realNow)) // nothing in the future
                    ->sort()->values();

                foreach ($times as $at) {
                    Carbon::setTestNow($at);
                    $sale = $this->ringUpSale($products, $customers, $sellers, $owner, $daysLeft < self::RUN_DOWN_DAYS);
                    // Now and then a mistake, voided by the owner on the spot: stock returned.
                    if ($sale && $voided < 6 && mt_rand(1, 220) === 1) {
                        Carbon::setTestNow($at->copy()->addSeconds(40));
                        $this->voids->void($sale, $owner, self::VOID_REASONS[array_rand(self::VOID_REASONS)]);
                        $voided++;
                    }
                }
            }
        } finally {
            Carbon::setTestNow();
        }

        return [
            'Products added' => Product::count() - $before['products'],
            'Customers added' => Customer::count() - $before['customers'],
            'Sales added' => Sale::count() - $before['sales'],
            'Low on stock' => Product::whereColumn('stock_quantity', '<=', 'reorder_level')->count(),
        ];
    }

    /**
     * Creates the missing products with their opening stock. A product that
     * already exists keeps its price and history; it joins in from its first
     * morning delivery.
     *
     * @param  Collection<string, Category>  $categories
     * @return Collection<int, array{product: Product, sku: string, weight: int, reorder: int, since: Carbon, existing: bool}>
     */
    private function addProducts(Collection $categories, User $owner, Carbon $start): Collection
    {
        return collect(self::PRODUCTS)->values()->map(function (array $row, int $index) use ($categories, $owner, $start) {
            [$category, $name, $sku, $price, $cost, $reorder, $weight, $description] = $row;

            $product = Product::withTrashed()->where('sku', $sku)->first();
            if ($product) {
                // Already in the shop: sells only from the day after its last recorded movement.
                $last = StockMovement::where('product_id', $product->id)->max('created_at');
                $since = $last ? Carbon::parse($last, 'UTC')->setTimezone($start->getTimezone())->addDay()->startOfDay() : $start->copy();

                return $product->trashed() || ! $product->is_active ? null
                    : ['product' => $product, 'sku' => $sku, 'weight' => $weight, 'reorder' => $product->reorder_level, 'since' => $since->max($start), 'existing' => true];
            }

            $product = Product::create([
                'category_id' => $categories[$category]->id,
                'sku' => $sku,
                'barcode' => $this->barcode($index),
                'name' => $name,
                'description' => $description,
                'price' => $price,
                'cost' => $cost,
                'reorder_level' => $reorder,
                'is_active' => true,
            ]);
            $this->stock->stockIn($product, $reorder * 5, $owner, 'Opening stock');

            return ['product' => $product, 'sku' => $sku, 'weight' => $weight, 'reorder' => $reorder, 'since' => $start->copy(), 'existing' => false];
        })->filter()->values();
    }

    private function addCustomers(): void
    {
        foreach (self::CUSTOMERS as [$name, $phone, $email, $notes]) {
            if (! Customer::where('phone', $phone)->orWhere('name', $name)->exists()) {
                Customer::create(['name' => $name, 'phone' => $phone, 'email' => $email, 'notes' => $notes]);
            }
        }
    }

    /**
     * Supplier deliveries at 07:30: twice a week, plus any day an item is
     * nearly out. Items in LEFT_RUNNING_LOW stop being restocked near the
     * end, so the dashboard has something to warn about.
     *
     * @param  Collection<int, array{product: Product, sku: string, weight: int, reorder: int, since: Carbon, existing: bool}>  $products
     */
    private function morningDelivery(Carbon $date, Collection $products, User $owner, int $daysLeft): void
    {
        Carbon::setTestNow($date->copy()->setTime(7, 30));
        $deliveryDay = $date->isMonday() || $date->isThursday();

        foreach ($products as $item) {
            if ($date->lt($item['since']) || ($daysLeft < self::RUN_DOWN_DAYS && isset(self::LEFT_RUNNING_LOW[$item['sku']]))) {
                continue;
            }
            $onHand = $item['product']->fresh()->stock_quantity;
            $target = max($item['reorder'] * 5, 12);
            $due = ($item['existing'] && $date->equalTo($item['since'])) // first top-up of a product the shop already had
                || $onHand <= $item['reorder']
                || ($deliveryDay && $onHand <= $item['reorder'] * 2);

            if ($due && $target > $onHand) {
                $this->stock->stockIn($item['product'], $target - $onHand, $owner, 'Supplier delivery, DO-'.$date->format('ymd').'-'.mt_rand(100, 999));
            }
        }
    }

    /** A damaged, expired or miscounted item written off, as happens in any shop. */
    private function stockCorrection(Carbon $date, Collection $products, User $owner): void
    {
        Carbon::setTestNow($date->copy()->setTime(21, 45));
        $item = $products->filter(fn ($i) => $date->gte($i['since']) && ! isset(self::LEFT_RUNNING_LOW[$i['sku']]))->random();
        $product = $item['product']->fresh();
        if ($product->stock_quantity < 2) {
            return;
        }
        $reason = ['Damaged packaging', 'Expired, removed from shelf', 'Stock count difference', 'Dented cans returned to supplier'][mt_rand(0, 3)];
        $this->stock->adjust($product, -mt_rand(1, min(3, $product->stock_quantity)), $owner, $reason);
    }

    /**
     * @param  Collection<int, array{product: Product, sku: string, weight: int, reorder: int, since: Carbon, existing: bool}>  $products
     * @param  Collection<int, Customer>  $customers
     * @param  Collection<int, User>  $sellers
     * @param  bool  $runningDown  hold back the LEFT_RUNNING_LOW units
     */
    private function ringUpSale(Collection $products, Collection $customers, Collection $sellers, User $owner, bool $runningDown): ?Sale
    {
        $available = $products->filter(fn ($i) => now()->gte($i['since']))->keyBy(fn ($i) => $i['product']->id);
        $weights = $available->map(fn ($i) => $i['weight'])->all();
        $wanted = [];
        foreach (range(1, $this->weightedPick([1 => 30, 2 => 30, 3 => 20, 4 => 12, 5 => 5, 6 => 3])) as $_) {
            $id = $this->weightedPick($weights);
            $wanted[$id] = min(($wanted[$id] ?? 0) + ($available[$id]['weight'] >= 6 ? mt_rand(1, 3) : 1), 6);
        }

        // Only what is on the shelf right now.
        $onHand = Product::whereKey(array_keys($wanted))->pluck('stock_quantity', 'id');
        $lines = collect($wanted)
            ->map(fn (int $qty, int $id) => ['product_id' => $id, 'quantity' => min($qty, (int) ($onHand[$id] ?? 0) - ($runningDown ? self::LEFT_RUNNING_LOW[$available[$id]['sku']] ?? 0 : 0))])
            ->filter(fn (array $line) => $line['quantity'] > 0)
            ->values()->all();
        if ($lines === []) {
            return null;
        }

        $subtotal = collect($lines)->sum(fn ($l) => (float) $available[$l['product_id']]['product']->price * $l['quantity']);
        $discount = $subtotal >= 30 && mt_rand(1, 8) === 1 ? '2.00' : ($subtotal >= 10 && mt_rand(1, 15) === 1 ? '0.50' : '0');
        $total = $subtotal - (float) $discount;
        $isCash = mt_rand(1, 100) <= 55;

        return $this->checkout->checkout(
            cashier: $sellers->isNotEmpty() && mt_rand(1, 5) > 1 ? $sellers->random() : $owner,
            items: $lines,
            paymentMethod: $isCash ? PaymentMethod::Cash : PaymentMethod::Card,
            amountTendered: $isCash ? $this->cashHandedOver($total) : null,
            discount: $discount,
            idempotencyKey: (string) Str::uuid(),
            customerId: mt_rand(1, 10) <= 3 ? $customers->random()->id : null,
        );
    }

    /** What a customer actually hands over: exact change, or the next RM 5, 10, 50 or 100 note. */
    private function cashHandedOver(float $total): string
    {
        $options = [$total, ceil($total / 5) * 5, ceil($total / 10) * 10, ceil($total / 50) * 50, ceil($total / 100) * 100];

        return number_format($options[$this->weightedPick([0 => 2, 1 => 3, 2 => 4, 3 => 3, 4 => 1])], 2, '.', '');
    }

    /** A valid EAN-13 under the Malaysian 955 prefix, unique per catalogue row. */
    private function barcode(int $index): ?string
    {
        $digits = self::BARCODE_PREFIX.str_pad((string) (31000 + $index * 7), 7, '0', STR_PAD_LEFT);
        $sum = 0;
        foreach (str_split($digits) as $i => $d) {
            $sum += (int) $d * ($i % 2 === 0 ? 1 : 3);
        }

        $barcode = $digits.((10 - $sum % 10) % 10);

        return Product::withTrashed()->where('barcode', $barcode)->exists() ? null : $barcode;
    }

    /**
     * @template K of array-key
     *
     * @param  array<K, int>  $weights
     * @return K
     */
    private function weightedPick(array $weights): int|string
    {
        $roll = mt_rand(1, array_sum($weights));
        foreach ($weights as $key => $weight) {
            if (($roll -= $weight) <= 0) {
                return $key;
            }
        }

        return array_key_last($weights);
    }
}

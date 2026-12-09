<?php

use App\Enums\TenantStatus;
use App\Enums\UserRole;
use App\Models\Category;
use App\Models\Central\PlatformAdmin;
use App\Models\Central\Tenant;
use App\Models\Product;
use App\Models\Sale;
use App\Models\User;
use Illuminate\Support\Carbon;

beforeEach(fn () => resetTenancy());
afterEach(fn () => resetTenancy());

it('creates a tenant from the command line', function () {
    $this->artisan('tenants:create', ['id' => 'acme', 'name' => 'Acme Mart', 'admin_email' => 'owner@acme.test'])
        ->expectsOutputToContain('is active')
        ->expectsOutputToContain('Admin password')
        ->assertSuccessful();

    $tenant = Tenant::find('acme');
    expect($tenant?->status)->toBe(TenantStatus::Active)
        ->and($tenant->run(fn () => User::where('email', 'owner@acme.test')->first()?->role))->toBe(UserRole::Admin);
});

it('reports validation errors and fails', function () {
    $this->artisan('tenants:create', ['id' => 'Bad_Id', 'name' => 'Bad', 'admin_email' => 'owner@bad.test'])
        ->expectsOutputToContain('lowercase letters')
        ->assertFailed();

    expect(Tenant::count())->toBe(0);
});

it('suspends and reactivates a tenant', function () {
    createTenant('acme');

    $this->artisan('tenants:set-status', ['id' => 'acme', 'status' => 'suspended'])->assertSuccessful();
    expect(Tenant::find('acme')->status)->toBe(TenantStatus::Suspended);

    $this->artisan('tenants:set-status', ['id' => 'acme', 'status' => 'active'])->assertSuccessful();
    expect(Tenant::find('acme')->status)->toBe(TenantStatus::Active);
});

it('refuses statuses other than active and suspended', function () {
    createTenant('acme');

    $this->artisan('tenants:set-status', ['id' => 'acme', 'status' => 'failed'])->assertFailed();
    expect(Tenant::find('acme')->status)->toBe(TenantStatus::Active);
});

it('adds a staff user to an existing tenant', function () {
    $tenant = createTenant('acme');

    $this->artisan('tenants:add-user', ['tenant' => 'acme', 'email' => 'siti@acme.test', 'name' => 'Siti', '--role' => 'cashier'])
        ->expectsOutputToContain('Password')
        ->assertSuccessful();

    expect($tenant->run(fn () => User::where('email', 'siti@acme.test')->first()?->role))->toBe(UserRole::Cashier);
});

it('refuses a duplicate email or an unknown role within the tenant', function () {
    createTenant('acme', adminEmail: 'owner@acme.test');

    $this->artisan('tenants:add-user', ['tenant' => 'acme', 'email' => 'owner@acme.test', 'name' => 'Dup'])->assertFailed();
    $this->artisan('tenants:add-user', ['tenant' => 'acme', 'email' => 'x@acme.test', 'name' => 'X', '--role' => 'owner'])->assertFailed();
});

it('creates a platform admin in the central database', function () {
    $this->artisan('platform:create-admin', ['email' => 'staff@kirasettle.test', 'name' => 'Staff'])
        ->expectsOutputToContain('Password')
        ->assertSuccessful();

    expect(PlatformAdmin::where('email', 'staff@kirasettle.test')->exists())->toBeTrue();
});

it('creates a consistent demo shop', function () {
    $this->artisan('kirasettle:demo', ['--id' => 'demo-shop', '--days' => 14])->expectsOutputToContain('Demo shop ready')->assertSuccessful();

    $tenant = Tenant::find('demo-shop');
    [$products, $unbalanced, $sales, $newest] = $tenant->run(fn () => [
        Product::count(),
        // Every product's stock must equal the sum of its ledger movements.
        Product::query()->whereRaw('stock_quantity <> (SELECT COALESCE(SUM(quantity), 0) FROM stock_movements WHERE product_id = products.id)')->count(),
        Sale::count(),
        Sale::max('created_at'),
    ]);

    expect($tenant->status)->toBe(TenantStatus::Active)
        ->and($products)->toBeGreaterThan(60)
        ->and($unbalanced)->toBe(0)
        ->and($sales)->toBeGreaterThan(100)
        // The sales lead up to today: the dashboard's "last 7 days" must have data.
        ->and(Carbon::parse($newest)->greaterThan(now()->subDays(2)))->toBeTrue();

    // Running it again without --fresh refuses instead of duplicating data.
    $this->artisan('kirasettle:demo', ['--id' => 'demo-shop'])->assertFailed();
});

it('adds demo data to an existing shop without touching what is there', function () {
    $this->artisan('tenants:create', ['id' => 'fill-me', 'name' => 'Fill Me', 'admin_email' => 'owner@fill.test'])->assertSuccessful();
    $tenant = Tenant::find('fill-me');
    $tenant->run(function () {
        $category = Category::create(['name' => 'Drinks']);
        Product::create(['category_id' => $category->id, 'sku' => 'BEV-COLA-330', 'name' => 'My Cola', 'price' => '3.00', 'reorder_level' => 5]);
    });

    $this->artisan('kirasettle:demo-data', ['tenant' => 'fill-me', '--days' => 10])
        ->expectsOutputToContain('Demo data added')
        ->expectsOutputToContain('nadia@fill-me.test')
        ->assertSuccessful();

    [$cola, $categories, $products, $unbalanced, $sales, $cashiers, $ownerStillThere] = $tenant->run(fn () => [
        Product::where('sku', 'BEV-COLA-330')->first(),
        Category::where('name', 'Drinks')->count(),
        Product::count(),
        Product::query()->whereRaw('stock_quantity <> (SELECT COALESCE(SUM(quantity), 0) FROM stock_movements WHERE product_id = products.id)')->count(),
        Sale::count(),
        User::where('role', 'cashier')->count(),
        User::where('email', 'owner@fill.test')->exists(),
    ]);

    expect($cola->name)->toBe('My Cola') // existing product reused, not replaced
        ->and($categories)->toBe(1)
        ->and($products)->toBeGreaterThan(60)
        ->and($unbalanced)->toBe(0)
        ->and($sales)->toBeGreaterThan(100)
        ->and($cashiers)->toBe(2)
        ->and($ownerStillThere)->toBeTrue();

    // A second run adds nothing.
    $this->artisan('kirasettle:demo-data', ['tenant' => 'fill-me'])->assertFailed();
    expect($tenant->run(fn () => Sale::count()))->toBe($sales);
});

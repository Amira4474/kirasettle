<?php

use App\Enums\UserRole;
use App\Models\Category;
use App\Models\Product;
use App\Support\CsvCell;

beforeEach(fn () => resetTenancy());
afterEach(fn () => resetTenancy());

/** Drinks: Cola 3.20, Water 1.50; Snacks: Crisps 2.00. Sales on 1 Dec (KL). */
function reportShop(): array
{
    $acme = createTenant('acme');
    [$cola, $water, $crisps] = $acme->run(function () {
        $drinks = Category::factory()->create(['name' => 'Drinks']);
        $snacks = Category::factory()->create(['name' => 'Snacks']);

        return [
            Product::factory()->withStock(50)->create(['name' => 'Cola', 'sku' => 'COLA', 'price' => '3.20', 'category_id' => $drinks->id]),
            Product::factory()->withStock(50)->create(['name' => 'Water', 'sku' => 'WATER', 'price' => '1.50', 'category_id' => $drinks->id]),
            Product::factory()->withStock(50)->create(['name' => '=HYPERLINK("http://evil.example")', 'sku' => 'CRISPS', 'price' => '2.00', 'category_id' => $snacks->id]),
        ];
    });
    $admin = signInTenantUser($acme);

    test()->travelTo(now()->setDate(2026, 12, 1)->setTime(4, 0)); // 12:00 in KL
    ringUp($acme, $admin, $cola, 2);   // 6.40
    ringUp($acme, $admin, $water, 4);  // 6.00
    ringUp($acme, $admin, $crisps, 1); // 2.00
    test()->travelBack();

    return [$acme, $cola, $water, $crisps];
}

it('reports by day, filling days without sales', function () {
    reportShop();

    $this->getJson(tenantApi('acme', '/reports/sales?from=2026-11-30&to=2026-12-02&group_by=day'))
        ->assertOk()
        ->assertJsonPath('data.0', ['date' => '2026-11-30', 'transactions' => 0, 'items_sold' => 0, 'revenue' => '0.00'])
        ->assertJsonPath('data.1', ['date' => '2026-12-01', 'transactions' => 3, 'items_sold' => 7, 'revenue' => '14.40'])
        ->assertJsonPath('meta.totals.revenue', '14.40');
});

it('ranks products and categories by revenue', function () {
    reportShop();
    $query = 'from=2026-12-01&to=2026-12-01';

    $products = $this->getJson(tenantApi('acme', "/reports/sales?{$query}&group_by=product"))->json('data');
    expect(array_column($products, 'sku'))->toBe(['COLA', 'WATER', 'CRISPS'])
        ->and($products[1]['quantity'])->toBe(4);

    $this->getJson(tenantApi('acme', "/reports/sales?{$query}&group_by=category"))
        ->assertJsonPath('data.0.name', 'Drinks')
        ->assertJsonPath('data.0.revenue', '12.40')
        ->assertJsonPath('data.1.name', 'Snacks');
});

it('exports CSV with formula-injection protection', function () {
    reportShop();

    $response = $this->get(tenantApi('acme', '/reports/sales/export?from=2026-12-01&to=2026-12-01&group_by=product'))->assertOk();

    expect($response->headers->get('content-type'))->toContain('text/csv')
        ->and($response->headers->get('content-disposition'))->toContain('sales-by-product-2026-12-01-to-2026-12-01.csv');

    $lines = array_map('str_getcsv', explode("\n", trim(substr($response->streamedContent(), 3)))); // skip the BOM
    expect($lines[0])->toBe(['Product', 'SKU', 'Quantity', 'Sales before discounts'])
        ->and($lines[1])->toBe(['Cola', 'COLA', '2', '6.40'])
        ->and($lines[3][0])->toBe('\'=HYPERLINK("http://evil.example")'); // shown as text, not run as a formula
});

it('neutralises every formula prefix but leaves numbers alone', function () {
    expect(CsvCell::safe('=1+1'))->toBe("'=1+1")
        ->and(CsvCell::safe('+cmd'))->toBe("'+cmd")
        ->and(CsvCell::safe('@SUM(A1)'))->toBe("'@SUM(A1)")
        ->and(CsvCell::safe('-x'))->toBe("'-x")
        ->and(CsvCell::safe('-2.50'))->toBe('-2.50')
        ->and(CsvCell::safe('Teh Tarik'))->toBe('Teh Tarik');
});

it('validates the range and is for admins only', function () {
    $acme = createTenant('acme');
    signInTenantUser($acme);

    $this->getJson(tenantApi('acme', '/reports/sales?from=2026-12-02&to=2026-12-01&group_by=day'))->assertJsonValidationErrors(['to']);
    $this->getJson(tenantApi('acme', '/reports/sales?from=2024-01-01&to=2026-01-01&group_by=day'))->assertJsonValidationErrors(['to']);
    $this->getJson(tenantApi('acme', '/reports/sales?from=2026-12-01&to=2026-12-01&group_by=cashier'))->assertJsonValidationErrors(['group_by']);

    signInTenantUser($acme, UserRole::Cashier);
    $this->getJson(tenantApi('acme', '/reports/sales?from=2026-12-01&to=2026-12-01&group_by=day'))->assertForbidden();
    $this->get(tenantApi('acme', '/reports/sales/export?from=2026-12-01&to=2026-12-01&group_by=day'))->assertForbidden();
});

it('reconciles product sales with revenue through the discounts', function () {
    $acme = createTenant('acme');
    $cola = $acme->run(fn () => Product::factory()->withStock(10)->create(['price' => '3.20']));
    $admin = signInTenantUser($acme);
    test()->travelTo(now()->setDate(2026, 12, 1)->setTime(4, 0));
    $acme->run(fn () => app(\App\Services\CheckoutService::class)->checkout(
        $admin, [['product_id' => $cola->id, 'quantity' => 2]], \App\Enums\PaymentMethod::Card, null, '0.40', 'discounted',
    ));
    test()->travelBack();

    $report = $this->getJson(tenantApi('acme', '/reports/sales?from=2026-12-01&to=2026-12-01&group_by=product'))->json();

    // Rows add up to gross sales; gross - discounts = revenue (what customers paid).
    expect($report['data'][0]['revenue'])->toBe('6.40')
        ->and($report['meta']['totals'])->toMatchArray(['gross_sales' => '6.40', 'discounts' => '0.40', 'revenue' => '6.00']);
});

<?php

use App\Enums\UserRole;
use App\Models\Product;
use App\Models\User;

beforeEach(fn () => resetTenancy());
afterEach(fn () => resetTenancy());

it("summarises today's completed sales in the shop's timezone, without voided sales", function () {
    $acme = createTenant('acme');
    [$cola, $water] = $acme->run(fn () => [
        Product::factory()->withStock(50)->create(['name' => 'Cola', 'price' => '3.20']),
        Product::factory()->withStock(50)->create(['name' => 'Water', 'price' => '1.50', 'reorder_level' => 100]), // low stock
    ]);
    $admin = signInTenantUser($acme);

    // "Today" in Kuala Lumpur is 1 Dec; 16:30 UTC on 30 Nov is already 00:30 on 1 Dec there.
    $this->travelTo(now()->setDate(2026, 11, 30)->setTime(15, 0)); // 23:00 KL, 30 Nov: yesterday
    ringUp($acme, $admin, $cola, 1);
    $this->travelTo(now()->setDate(2026, 11, 30)->setTime(16, 30)); // 00:30 KL, 1 Dec: today
    ringUp($acme, $admin, $cola, 2);       // 6.40
    ringUp($acme, $admin, $water, 3);      // 4.50
    $voided = ringUp($acme, $admin, $cola, 5);
    $this->postJson(tenantApi('acme', "/sales/{$voided->id}/void"), ['reason' => 'Test'])->assertOk();

    $response = $this->getJson(tenantApi('acme', '/dashboard/summary'))->assertOk();
    $this->travelBack();

    expect($response->json('data.scope'))->toBe('shop')
        ->and($response->json('data.today'))->toBe(['transactions' => 2, 'gross_sales' => '10.90', 'discounts' => '0.00', 'revenue' => '10.90', 'items_sold' => 5, 'average_sale' => '5.45'])
        ->and(array_column($response->json('data.last_7_days'), 'date'))->toHaveCount(7)
        ->and(collect($response->json('data.last_7_days'))->firstWhere('date', '2026-11-30')['revenue'])->toBe('3.20')
        ->and(collect($response->json('data.last_7_days'))->firstWhere('date', '2026-12-01')['revenue'])->toBe('10.90')
        ->and(collect($response->json('data.last_7_days'))->firstWhere('date', '2026-11-25')['revenue'])->toBe('0.00') // quiet day still present
        ->and($response->json('data.low_stock.count'))->toBe(1)
        ->and($response->json('data.low_stock.products.0.name'))->toBe('Water')
        ->and($response->json('data.recent_sales'))->toHaveCount(3); // the voided sale is not "recent sales"
});

it("shows cashiers only their own figures", function () {
    $acme = createTenant('acme');
    [$cola, $siti, $ali] = $acme->run(fn () => [
        Product::factory()->withStock(50)->create(['price' => '2.00']),
        User::factory()->create(['role' => UserRole::Cashier]),
        User::factory()->create(['role' => UserRole::Cashier]),
    ]);
    ringUp($acme, $siti, $cola, 1);
    ringUp($acme, $ali, $cola, 4);

    $this->actingAs($siti, 'web');
    fromSpa('acme.localhost');

    $this->getJson(tenantApi('acme', '/dashboard/summary'))
        ->assertJsonPath('data.scope', 'own')
        ->assertJsonPath('data.today.revenue', '2.00')
        ->assertJsonCount(1, 'data.recent_sales');
});

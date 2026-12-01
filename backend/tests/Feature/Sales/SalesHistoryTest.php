<?php

use App\Enums\PaymentMethod;
use App\Enums\StockMovementType;
use App\Enums\UserRole;
use App\Models\Product;
use App\Models\Sale;
use App\Models\StockMovement;
use App\Models\User;
use App\Services\CheckoutService;
use Illuminate\Support\Str;

beforeEach(fn () => resetTenancy());
afterEach(fn () => resetTenancy());

/** Ring up a card sale directly through the service (inside the tenant). */
function ringUp($tenant, User $cashier, Product $product, int $quantity = 1): Sale
{
    return $tenant->run(fn () => app(CheckoutService::class)->checkout(
        $cashier, [['product_id' => $product->id, 'quantity' => $quantity]], PaymentMethod::Card, null, '0', (string) Str::uuid(),
    ));
}

it('lists all sales for admins but only their own for cashiers', function () {
    $acme = createTenant('acme');
    [$product, $siti, $ali] = $acme->run(fn () => [
        Product::factory()->withStock(10)->create(),
        User::factory()->create(['role' => UserRole::Cashier, 'name' => 'Siti']),
        User::factory()->create(['role' => UserRole::Cashier, 'name' => 'Ali']),
    ]);
    ringUp($acme, $siti, $product);
    ringUp($acme, $ali, $product);

    signInTenantUser($acme, UserRole::Admin);
    $this->getJson(tenantApi('acme', '/sales'))->assertJsonPath('meta.total', 2);

    $this->actingAs($siti, 'web');
    $this->getJson(tenantApi('acme', '/sales'))
        ->assertJsonPath('meta.total', 1)
        ->assertJsonPath('data.0.cashier.name', 'Siti');
});

it('filters by receipt number, status and shop-local date', function () {
    $acme = createTenant('acme');
    $product = $acme->run(fn () => Product::factory()->withStock(10)->create());
    $admin = signInTenantUser($acme);

    $this->travelTo(now()->setDate(2026, 11, 30)->setTime(15, 30)); // 15:30 UTC = 23:30 in Kuala Lumpur, 30 Nov
    $first = ringUp($acme, $admin, $product);
    $this->travelTo(now()->setDate(2026, 11, 30)->setTime(16, 30)); // 16:30 UTC = 00:30 on 1 Dec in Kuala Lumpur
    $second = ringUp($acme, $admin, $product);
    $this->travelBack();

    $this->getJson(tenantApi('acme', '/sales?from=2026-12-01&to=2026-12-01'))
        ->assertJsonPath('meta.total', 1)
        ->assertJsonPath('data.0.id', $second->id);
    // Different shop-local days, so both receipts end in -0001: numbering restarts daily.
    expect([$first->receipt_no, $second->receipt_no])->toBe(['KS-20261130-0001', 'KS-20261201-0001']);
    $this->getJson(tenantApi('acme', '/sales?search='.$first->receipt_no))
        ->assertJsonPath('meta.total', 1)
        ->assertJsonPath('data.0.id', $first->id);
    $this->getJson(tenantApi('acme', '/sales?status=voided'))->assertJsonPath('meta.total', 0);
    $this->getJson(tenantApi('acme', '/sales?from=2026-12-02&to=2026-12-01'))->assertJsonValidationErrors(['to']);
});

it('voids a sale: keeps it, records who and why, and returns the stock through the ledger', function () {
    $acme = createTenant('acme');
    $product = $acme->run(fn () => Product::factory()->withStock(10)->create());
    $admin = signInTenantUser($acme);
    $sale = ringUp($acme, $admin, $product, 3);

    $this->postJson(tenantApi('acme', "/sales/{$sale->id}/void"), ['reason' => 'Customer changed mind'])
        ->assertOk()
        ->assertJsonPath('data.status', 'voided')
        ->assertJsonPath('data.void_reason', 'Customer changed mind')
        ->assertJsonPath('data.voided_by.id', $admin->id)
        ->assertJsonPath('data.receipt_no', $sale->receipt_no);

    $movement = $acme->run(fn () => StockMovement::where('type', StockMovementType::Void)->sole());
    expect($acme->run(fn () => $product->fresh()->stock_quantity))->toBe(10)
        ->and($movement->quantity)->toBe(3)
        ->and($movement->reference_id)->toBe($sale->id);
});

it('cannot void the same sale twice', function () {
    $acme = createTenant('acme');
    $product = $acme->run(fn () => Product::factory()->withStock(10)->create());
    $admin = signInTenantUser($acme);
    $sale = ringUp($acme, $admin, $product, 2);

    $this->postJson(tenantApi('acme', "/sales/{$sale->id}/void"), ['reason' => 'Mistake'])->assertOk();
    $this->postJson(tenantApi('acme', "/sales/{$sale->id}/void"), ['reason' => 'Mistake'])
        ->assertStatus(409)
        ->assertJsonPath('code', 'sale_already_voided');

    expect($acme->run(fn () => $product->fresh()->stock_quantity))->toBe(10); // returned once, not twice
});

it('returns stock even if the product was archived after the sale', function () {
    $acme = createTenant('acme');
    $product = $acme->run(fn () => Product::factory()->withStock(5)->create());
    $admin = signInTenantUser($acme);
    $sale = ringUp($acme, $admin, $product, 2);
    $acme->run(fn () => $product->delete());

    $this->postJson(tenantApi('acme', "/sales/{$sale->id}/void"), ['reason' => 'Recall'])->assertOk();

    expect($acme->run(fn () => Product::withTrashed()->find($product->id)->stock_quantity))->toBe(5);
});

it('only lets admins void, and requires a reason', function () {
    $acme = createTenant('acme');
    $product = $acme->run(fn () => Product::factory()->withStock(5)->create());
    $cashier = signInTenantUser($acme, UserRole::Cashier);
    $sale = ringUp($acme, $cashier, $product);

    $this->postJson(tenantApi('acme', "/sales/{$sale->id}/void"), ['reason' => 'x'])->assertForbidden();

    signInTenantUser($acme, UserRole::Admin);
    $this->postJson(tenantApi('acme', "/sales/{$sale->id}/void"), [])->assertJsonValidationErrors(['reason']);
});

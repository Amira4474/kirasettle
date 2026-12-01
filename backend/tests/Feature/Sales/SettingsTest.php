<?php

use App\Enums\PaymentMethod;
use App\Enums\UserRole;
use App\Models\Central\Tenant;
use App\Models\Product;
use App\Services\CheckoutService;

beforeEach(fn () => resetTenancy());
afterEach(fn () => resetTenancy());

it('starts every shop with default settings that all staff can read', function () {
    $acme = createTenant('acme', 'Acme Mart');
    signInTenantUser($acme, UserRole::Cashier);

    $this->getJson(tenantApi('acme', '/settings'))->assertOk()->assertExactJson(['data' => [
        'name' => 'Acme Mart', 'currency' => 'MYR', 'timezone' => 'Asia/Kuala_Lumpur', 'receipt_header' => null, 'receipt_footer' => null,
    ]]);
    $this->putJson(tenantApi('acme', '/settings'), ['name' => 'X', 'currency' => 'SGD', 'timezone' => 'Asia/Singapore'])->assertForbidden();
});

it('lets an admin change the settings, including the central shop name', function () {
    $acme = createTenant('acme', 'Acme Mart');
    signInTenantUser($acme);

    $this->putJson(tenantApi('acme', '/settings'), [
        'name' => 'Acme Mart Bangsar',
        'currency' => 'SGD',
        'timezone' => 'Asia/Singapore',
        'receipt_header' => 'Jalan Telawi 3, Bangsar',
        'receipt_footer' => 'Thank you! Goods sold are not returnable.',
    ])->assertOk()->assertJsonPath('data.currency', 'SGD');

    expect(Tenant::find('acme')->name)->toBe('Acme Mart Bangsar');
    $this->getJson(tenantApi('acme', '/tenant'))->assertJsonPath('data.currency', 'SGD')->assertJsonPath('data.name', 'Acme Mart Bangsar');
});

it('validates currency and timezone', function () {
    $acme = createTenant('acme');
    signInTenantUser($acme);

    $this->putJson(tenantApi('acme', '/settings'), ['name' => 'Acme', 'currency' => 'XXX', 'timezone' => 'Mars/Olympus'])
        ->assertJsonValidationErrors(['currency', 'timezone']);
});

it("dates receipt numbers in the shop's timezone", function () {
    $acme = createTenant('acme');
    $product = $acme->run(fn () => Product::factory()->withStock(5)->create());
    $admin = signInTenantUser($acme);

    // 30 Nov 20:00 UTC is already 1 Dec 04:00 in Kuala Lumpur (UTC+8).
    $this->travelTo(now()->setDate(2026, 11, 30)->setTime(20, 0));
    $sale = $acme->run(fn () => app(CheckoutService::class)->checkout($admin, [['product_id' => $product->id, 'quantity' => 1]], PaymentMethod::Card, null, '0', 'tz-test'));
    $this->travelBack();

    expect($sale->receipt_no)->toBe('KS-20261201-0001');
});

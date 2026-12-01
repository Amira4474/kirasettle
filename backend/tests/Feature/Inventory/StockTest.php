<?php

use App\Enums\StockMovementType;
use App\Enums\UserRole;
use App\Models\Product;
use App\Models\StockMovement;

beforeEach(fn () => resetTenancy());
afterEach(fn () => resetTenancy());

it('records stock received, updating the product and the ledger', function () {
    $acme = createTenant('acme');
    $product = $acme->run(fn () => Product::factory()->create(['name' => 'Cola']));
    $admin = signInTenantUser($acme);

    $this->postJson(tenantApi('acme', "/products/{$product->id}/stock-in"), ['quantity' => 24, 'note' => 'Invoice INV-1001'])
        ->assertCreated()
        ->assertJsonPath('data.type', 'stock_in')
        ->assertJsonPath('data.quantity', 24)
        ->assertJsonPath('data.balance_after', 24)
        ->assertJsonPath('data.reason', 'Invoice INV-1001')
        ->assertJsonPath('data.user.id', $admin->id)
        ->assertJsonPath('product.stock_quantity', 24);

    expect($acme->run(fn () => $product->fresh()->stock_quantity))->toBe(24);
});

it('adjusts stock with a reason, in both directions', function () {
    $acme = createTenant('acme');
    $product = $acme->run(fn () => Product::factory()->withStock(10)->create());
    signInTenantUser($acme);

    $this->postJson(tenantApi('acme', "/products/{$product->id}/adjustments"), ['quantity' => -3, 'reason' => 'Damaged'])
        ->assertCreated()
        ->assertJsonPath('data.quantity', -3)
        ->assertJsonPath('data.balance_after', 7);

    $this->postJson(tenantApi('acme', "/products/{$product->id}/adjustments"), ['quantity' => 2, 'reason' => 'Found in back room'])
        ->assertJsonPath('data.balance_after', 9);
});

it('never lets stock go below zero, and leaves no trace when refused', function () {
    $acme = createTenant('acme');
    $product = $acme->run(fn () => Product::factory()->withStock(2)->create());
    signInTenantUser($acme);

    $this->postJson(tenantApi('acme', "/products/{$product->id}/adjustments"), ['quantity' => -5, 'reason' => 'Damaged'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['quantity' => 'Only 2 in stock']);

    expect($acme->run(fn () => $product->fresh()->stock_quantity))->toBe(2)
        ->and($acme->run(fn () => StockMovement::count()))->toBe(0);
});

it('validates quantities and the reason', function () {
    $acme = createTenant('acme');
    $product = $acme->run(fn () => Product::factory()->create());
    signInTenantUser($acme);

    $this->postJson(tenantApi('acme', "/products/{$product->id}/stock-in"), ['quantity' => 0])->assertJsonValidationErrors(['quantity']);
    $this->postJson(tenantApi('acme', "/products/{$product->id}/stock-in"), ['quantity' => -4])->assertJsonValidationErrors(['quantity']);
    $this->postJson(tenantApi('acme', "/products/{$product->id}/stock-in"), ['quantity' => 1.5])->assertJsonValidationErrors(['quantity']);
    $this->postJson(tenantApi('acme', "/products/{$product->id}/adjustments"), ['quantity' => 0, 'reason' => 'x'])
        ->assertJsonValidationErrors(['quantity' => 'cannot be zero']);
    $this->postJson(tenantApi('acme', "/products/{$product->id}/adjustments"), ['quantity' => -1])
        ->assertJsonValidationErrors(['reason']);
});

it('keeps the ledger consistent with the stock level', function () {
    $acme = createTenant('acme');
    $product = $acme->run(fn () => Product::factory()->create());
    signInTenantUser($acme);

    foreach ([['stock-in', 30], ['adjustments', -4], ['stock-in', 6], ['adjustments', -12]] as [$endpoint, $quantity]) {
        $this->postJson(tenantApi('acme', "/products/{$product->id}/{$endpoint}"), ['quantity' => $quantity, 'reason' => 'Test'])->assertCreated();
    }

    [$stock, $sum, $lastBalance] = $acme->run(fn () => [
        $product->fresh()->stock_quantity,
        (int) StockMovement::where('product_id', $product->id)->sum('quantity'),
        StockMovement::where('product_id', $product->id)->latest('id')->value('balance_after'),
    ]);

    expect($stock)->toBe(20)->and($sum)->toBe(20)->and($lastBalance)->toBe(20);
});

it('lists movements newest first, filterable by product and type', function () {
    $acme = createTenant('acme');
    [$cola, $water] = $acme->run(fn () => [Product::factory()->create(['name' => 'Cola']), Product::factory()->create(['name' => 'Water'])]);
    signInTenantUser($acme);
    $this->postJson(tenantApi('acme', "/products/{$cola->id}/stock-in"), ['quantity' => 5])->assertCreated();
    $this->postJson(tenantApi('acme', "/products/{$water->id}/stock-in"), ['quantity' => 8])->assertCreated();
    $this->postJson(tenantApi('acme', "/products/{$cola->id}/adjustments"), ['quantity' => -1, 'reason' => 'Damaged'])->assertCreated();

    $this->getJson(tenantApi('acme', '/stock-movements'))
        ->assertJsonPath('meta.total', 3)
        ->assertJsonPath('data.0.type', 'adjustment')
        ->assertJsonPath('data.0.product.name', 'Cola');

    $this->getJson(tenantApi('acme', "/stock-movements?product_id={$water->id}"))->assertJsonPath('meta.total', 1);
    $this->getJson(tenantApi('acme', '/stock-movements?type=stock_in'))->assertJsonPath('meta.total', 2);
    $this->getJson(tenantApi('acme', '/stock-movements?type=nonsense'))->assertUnprocessable();
});

it('lets cashiers read the history but not change stock', function () {
    $acme = createTenant('acme');
    $product = $acme->run(fn () => Product::factory()->create());
    signInTenantUser($acme, UserRole::Cashier);

    $this->getJson(tenantApi('acme', '/stock-movements'))->assertOk();
    $this->postJson(tenantApi('acme', "/products/{$product->id}/stock-in"), ['quantity' => 5])->assertForbidden();
    $this->postJson(tenantApi('acme', "/products/{$product->id}/adjustments"), ['quantity' => 5, 'reason' => 'x'])->assertForbidden();
});

it('refuses stock changes for archived products, but keeps their history readable', function () {
    $acme = createTenant('acme');
    $product = $acme->run(fn () => Product::factory()->create(['name' => 'Old Item']));
    signInTenantUser($acme);
    $this->postJson(tenantApi('acme', "/products/{$product->id}/stock-in"), ['quantity' => 3])->assertCreated();
    $acme->run(fn () => $product->delete());

    $this->postJson(tenantApi('acme', "/products/{$product->id}/stock-in"), ['quantity' => 3])->assertNotFound();
    $this->getJson(tenantApi('acme', '/stock-movements'))->assertJsonPath('data.0.product.name', 'Old Item');
});

it('keeps stock ledgers separate per shop', function () {
    $alpha = createTenant('alpha');
    $bravo = createTenant('bravo');
    $alphaProduct = $alpha->run(fn () => Product::factory()->create());
    signInTenantUser($bravo);

    $this->postJson(tenantApi('bravo', "/products/{$alphaProduct->id}/stock-in"), ['quantity' => 5])->assertNotFound();
    $this->getJson(tenantApi('bravo', '/stock-movements'))->assertJsonPath('meta.total', 0);
});

it('records the movement type the service is given', function () {
    // StockService::record() is what the POS checkout will call in Milestone 9.
    $acme = createTenant('acme');
    $movement = $acme->run(function () {
        $product = Product::factory()->withStock(5)->create();
        $user = \App\Models\User::first();

        return app(\App\Services\StockService::class)->record($product, StockMovementType::Sale, -2, $user, 'Receipt test');
    });

    expect($movement->type)->toBe(StockMovementType::Sale)->and($movement->balance_after)->toBe(3);
});

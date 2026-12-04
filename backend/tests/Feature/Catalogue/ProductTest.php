<?php

use App\Enums\UserRole;
use App\Models\Category;
use App\Models\Product;

beforeEach(fn () => resetTenancy());
afterEach(fn () => resetTenancy());

/** Valid create payload, overridable per test. */
function productPayload(int $categoryId, array $overrides = []): array
{
    return [
        'category_id' => $categoryId,
        'sku' => 'bev-cola-330',
        'barcode' => '9556001234567',
        'name' => 'Cola 330ml',
        'description' => null,
        'price' => '2.50',
        'cost' => '1.10',
        'reorder_level' => 12,
        'is_active' => true,
        ...$overrides,
    ];
}

it('lets an admin create a product, with money kept as exact decimal strings', function () {
    $acme = createTenant('acme');
    $drinks = $acme->run(fn () => Category::factory()->create(['name' => 'Drinks']));
    signInTenantUser($acme);

    $this->postJson(tenantApi('acme', '/products'), productPayload($drinks->id, ['price' => '2.5', 'cost' => '1']))
        ->assertCreated()
        ->assertJsonPath('data.sku', 'BEV-COLA-330')     // normalised to upper case
        ->assertJsonPath('data.price', '2.50')           // string with two decimals, never a float
        ->assertJsonPath('data.cost', '1.00')
        ->assertJsonPath('data.stock_quantity', 0)       // stock only changes via stock movements
        ->assertJsonPath('data.is_low_stock', true)      // 0 <= reorder level 12
        ->assertJsonPath('data.category', ['id' => $drinks->id, 'name' => 'Drinks']);
});

it('ignores attempts to set stock through the product form', function () {
    $acme = createTenant('acme');
    $category = $acme->run(fn () => Category::factory()->create());
    signInTenantUser($acme);

    $this->postJson(tenantApi('acme', '/products'), productPayload($category->id, ['stock_quantity' => 999]))
        ->assertCreated()
        ->assertJsonPath('data.stock_quantity', 0);
});

it('rejects invalid money and other bad input', function () {
    $acme = createTenant('acme');
    $category = $acme->run(fn () => Category::factory()->create());
    signInTenantUser($acme);

    $this->postJson(tenantApi('acme', '/products'), productPayload($category->id, [
        'price' => '12.345',   // three decimals
        'cost' => '-1',        // negative
        'sku' => 'has space',  // bad characters
        'category_id' => 999,  // doesn't exist in this shop
        'reorder_level' => -5,
    ]))->assertUnprocessable()->assertJsonValidationErrors(['price', 'cost', 'sku', 'category_id', 'reorder_level']);

    // Money as a JSON number is refused: 0.1 + 0.2 is 0.30000000000000004 in
    // JavaScript, and PHP may silently round such a float before validation.
    $this->postJson(tenantApi('acme', '/products'), productPayload($category->id, ['price' => 0.30000000000000004]))
        ->assertJsonValidationErrors(['price' => 'as text']);
    $this->postJson(tenantApi('acme', '/products'), productPayload($category->id, ['price' => 12]))
        ->assertJsonValidationErrors(['price' => 'as text']);
});

it('keeps SKUs and barcodes unique, including archived products', function () {
    $acme = createTenant('acme');
    $category = $acme->run(fn () => Category::factory()->create());
    $acme->run(fn () => Product::factory()->create(['category_id' => $category->id, 'sku' => 'OLD-1', 'barcode' => '111'])->delete());
    signInTenantUser($acme);

    $this->postJson(tenantApi('acme', '/products'), productPayload($category->id, ['sku' => 'old-1', 'barcode' => '111']))
        ->assertJsonValidationErrors([
            'sku' => 'possibly an archived one',
            'barcode' => 'possibly an archived one',
        ]);
});

it('updates a product while keeping its own SKU', function () {
    $acme = createTenant('acme');
    $product = $acme->run(fn () => Product::factory()->create(['sku' => 'KEEP-1']));
    signInTenantUser($acme);

    $this->putJson(tenantApi('acme', "/products/{$product->id}"), productPayload($product->category_id, ['sku' => 'KEEP-1', 'barcode' => null, 'price' => '9.90', 'is_active' => false]))
        ->assertOk()
        ->assertJsonPath('data.price', '9.90')
        ->assertJsonPath('data.is_active', false);
});

it('archives a product: hidden from the list, still in the database', function () {
    $acme = createTenant('acme');
    $product = $acme->run(fn () => Product::factory()->create());
    signInTenantUser($acme);

    $this->deleteJson(tenantApi('acme', "/products/{$product->id}"))->assertNoContent();

    $this->getJson(tenantApi('acme', '/products'))->assertJsonPath('meta.total', 0);
    expect($acme->run(fn () => Product::withTrashed()->find($product->id)?->trashed()))->toBeTrue();
});

it('lets cashiers read products without the cost price, and nothing more', function () {
    $acme = createTenant('acme');
    $product = $acme->run(fn () => Product::factory()->create(['cost' => '4.00']));
    signInTenantUser($acme, UserRole::Cashier);

    $response = $this->getJson(tenantApi('acme', "/products/{$product->id}"))->assertOk();
    expect($response->json('data'))->not->toHaveKey('cost');

    $this->postJson(tenantApi('acme', '/products'), productPayload($product->category_id))->assertForbidden();
    $this->putJson(tenantApi('acme', "/products/{$product->id}"), productPayload($product->category_id))->assertForbidden();
    $this->deleteJson(tenantApi('acme', "/products/{$product->id}"))->assertForbidden();
});

it('filters by search, category, status and low stock', function () {
    $acme = createTenant('acme');
    $acme->run(function () {
        $drinks = Category::factory()->create(['name' => 'Drinks']);
        $snacks = Category::factory()->create(['name' => 'Snacks']);
        Product::factory()->withStock(50)->create(['category_id' => $drinks->id, 'name' => 'Cola', 'sku' => 'BEV-1', 'barcode' => '5000']);
        Product::factory()->withStock(2)->create(['category_id' => $drinks->id, 'name' => 'Orange Juice', 'sku' => 'BEV-2', 'reorder_level' => 5]);
        Product::factory()->inactive()->withStock(50)->create(['category_id' => $snacks->id, 'name' => 'Crisps', 'sku' => 'SNK-1']);
    });
    signInTenantUser($acme, UserRole::Cashier);
    $snacksId = $acme->run(fn () => Category::where('name', 'Snacks')->value('id'));
    $names = fn (string $query) => collect($this->getJson(tenantApi('acme', "/products{$query}"))->json('data'))->pluck('name')->all();

    expect($names(''))->toBe(['Cola', 'Crisps', 'Orange Juice'])   // sorted by name
        ->and($names('?search=bev-2'))->toBe(['Orange Juice'])      // SKU
        ->and($names('?search=5000'))->toBe(['Cola'])               // exact barcode
        ->and($names("?category_id={$snacksId}"))->toBe(['Crisps'])
        ->and($names('?status=inactive'))->toBe(['Crisps'])
        ->and($names('?low_stock=1'))->toBe(['Orange Juice']);
});

it('refuses to delete a category that still has products, even archived ones', function () {
    $acme = createTenant('acme');
    $category = $acme->run(fn () => Category::factory()->create());
    $acme->run(fn () => Product::factory()->create(['category_id' => $category->id])->delete());
    signInTenantUser($acme);

    $this->deleteJson(tenantApi('acme', "/categories/{$category->id}"))
        ->assertStatus(409)
        ->assertJsonPath('code', 'category_has_products');
});

it("keeps each shop's products separate", function () {
    $alpha = createTenant('alpha');
    $bravo = createTenant('bravo');
    $alphaProduct = $alpha->run(fn () => Product::factory()->create());
    signInTenantUser($bravo);

    $this->getJson(tenantApi('bravo', '/products'))->assertJsonPath('meta.total', 0);
    $this->getJson(tenantApi('bravo', "/products/{$alphaProduct->id}"))->assertNotFound();
});

it('pages by the requested size, up to 100', function () {
    $acme = createTenant('acme');
    $acme->run(fn () => Product::factory()->count(20)->create());
    signInTenantUser($acme, UserRole::Cashier);

    $this->getJson(tenantApi('acme', '/products?per_page=48'))->assertJsonPath('meta.per_page', 48)->assertJsonCount(20, 'data');
    $this->getJson(tenantApi('acme', '/products'))->assertJsonPath('meta.per_page', 15);
    $this->getJson(tenantApi('acme', '/products?per_page=500'))->assertJsonValidationErrors(['per_page']);
});

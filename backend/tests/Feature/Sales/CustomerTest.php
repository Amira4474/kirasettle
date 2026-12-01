<?php

use App\Enums\UserRole;
use App\Models\Customer;
use App\Models\Product;
use Illuminate\Support\Str;

beforeEach(fn () => resetTenancy());
afterEach(fn () => resetTenancy());

it('lets cashiers create and update customers but not delete them', function () {
    $acme = createTenant('acme');
    signInTenantUser($acme, UserRole::Cashier);

    $id = $this->postJson(tenantApi('acme', '/customers'), ['name' => 'Nur Aisyah', 'phone' => '+60 12-345 6789'])
        ->assertCreated()
        ->assertJsonPath('data.name', 'Nur Aisyah')
        ->json('data.id');
    $this->putJson(tenantApi('acme', "/customers/{$id}"), ['name' => 'Nur Aisyah', 'email' => 'aisyah@example.test'])
        ->assertOk()
        ->assertJsonPath('data.email', 'aisyah@example.test');

    $this->deleteJson(tenantApi('acme', "/customers/{$id}"))->assertForbidden();
});

it('validates customer details', function () {
    $acme = createTenant('acme');
    signInTenantUser($acme);

    $this->postJson(tenantApi('acme', '/customers'), ['name' => '', 'phone' => 'call me', 'email' => 'nope'])
        ->assertJsonValidationErrors(['name', 'phone', 'email']);
});

it('searches by name, phone or email, with sales counts', function () {
    $acme = createTenant('acme');
    $acme->run(function () {
        Customer::factory()->create(['name' => 'Ahmad', 'phone' => '0123456789', 'email' => null]);
        Customer::factory()->create(['name' => 'Mei Ling', 'phone' => null, 'email' => 'mei@example.test']);
    });
    signInTenantUser($acme, UserRole::Cashier);

    $this->getJson(tenantApi('acme', '/customers?search=345'))->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.name', 'Ahmad');
    $this->getJson(tenantApi('acme', '/customers?search=mei@'))->assertJsonPath('data.0.name', 'Mei Ling');
    $this->getJson(tenantApi('acme', '/customers'))->assertJsonPath('data.0.sales_count', 0);
});

it('links a customer to a sale at checkout, and then refuses to delete them', function () {
    $acme = createTenant('acme');
    [$product, $customer] = $acme->run(fn () => [Product::factory()->withStock(5)->create(), Customer::factory()->create(['name' => 'Regular'])]);
    signInTenantUser($acme);

    $this->withHeader('Idempotency-Key', (string) Str::uuid())
        ->postJson(tenantApi('acme', '/sales'), [
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
            'payment_method' => 'card',
            'customer_id' => $customer->id,
        ])->assertCreated()->assertJsonPath('data.customer.name', 'Regular');

    $this->getJson(tenantApi('acme', "/sales?customer_id={$customer->id}"))->assertJsonPath('meta.total', 1);
    $this->deleteJson(tenantApi('acme', "/customers/{$customer->id}"))->assertStatus(409)->assertJsonPath('code', 'customer_has_sales');
});

it('deletes a customer without sales (admin) and rejects unknown customers at checkout', function () {
    $acme = createTenant('acme');
    [$product, $customer] = $acme->run(fn () => [Product::factory()->withStock(5)->create(), Customer::factory()->create()]);
    signInTenantUser($acme);

    $this->deleteJson(tenantApi('acme', "/customers/{$customer->id}"))->assertNoContent();
    $this->withHeader('Idempotency-Key', (string) Str::uuid())
        ->postJson(tenantApi('acme', '/sales'), ['items' => [['product_id' => $product->id, 'quantity' => 1]], 'payment_method' => 'card', 'customer_id' => $customer->id])
        ->assertJsonValidationErrors(['customer_id']);
});

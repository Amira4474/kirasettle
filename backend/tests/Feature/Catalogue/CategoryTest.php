<?php

use App\Enums\UserRole;
use App\Models\Category;

beforeEach(fn () => resetTenancy());
afterEach(fn () => resetTenancy());

it('requires a signed-in user', function () {
    createTenant('acme');

    fromSpa('acme.localhost')->getJson(tenantApi('acme', '/categories'))->assertUnauthorized();
});

it('lets an admin create, rename and delete a category', function () {
    $acme = createTenant('acme');
    signInTenantUser($acme, UserRole::Admin);

    $id = $this->postJson(tenantApi('acme', '/categories'), ['name' => '  Hot Drinks ', 'description' => ''])
        ->assertCreated()
        ->assertJsonPath('data.name', 'Hot Drinks')      // trimmed
        ->assertJsonPath('data.slug', 'hot-drinks')
        ->assertJsonPath('data.description', null)       // "" stored as NULL
        ->json('data.id');

    $this->putJson(tenantApi('acme', "/categories/{$id}"), ['name' => 'Coffee & Tea'])
        ->assertOk()
        ->assertJsonPath('data.slug', 'coffee-tea');

    $this->deleteJson(tenantApi('acme', "/categories/{$id}"))->assertNoContent();

    expect($acme->run(fn () => Category::count()))->toBe(0);
});

it('lets a cashier read categories but not change them', function () {
    $acme = createTenant('acme');
    $category = $acme->run(fn () => Category::factory()->create(['name' => 'Snacks']));
    signInTenantUser($acme, UserRole::Cashier);

    $this->getJson(tenantApi('acme', '/categories'))->assertOk()->assertJsonPath('data.0.name', 'Snacks');
    $this->getJson(tenantApi('acme', "/categories/{$category->id}"))->assertOk();

    $this->postJson(tenantApi('acme', '/categories'), ['name' => 'New'])->assertForbidden();
    $this->putJson(tenantApi('acme', "/categories/{$category->id}"), ['name' => 'Renamed'])->assertForbidden();
    $this->deleteJson(tenantApi('acme', "/categories/{$category->id}"))->assertForbidden();

    expect($acme->run(fn () => Category::sole()->name))->toBe('Snacks');
});

it('rejects duplicate names, case-insensitively, but allows keeping your own name', function () {
    $acme = createTenant('acme');
    $acme->run(fn () => Category::factory()->create(['name' => 'Beverages']));
    $snacks = $acme->run(fn () => Category::factory()->create(['name' => 'Snacks']));
    signInTenantUser($acme);

    $this->postJson(tenantApi('acme', '/categories'), ['name' => 'beverages'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['name' => 'has already been taken']);

    $this->putJson(tenantApi('acme', "/categories/{$snacks->id}"), ['name' => 'Snacks', 'description' => 'Chips and nuts'])
        ->assertOk();
});

it('validates the fields', function () {
    $acme = createTenant('acme');
    signInTenantUser($acme);

    $this->postJson(tenantApi('acme', '/categories'), ['name' => '', 'description' => str_repeat('x', 501)])
        ->assertJsonValidationErrors(['name', 'description']);
    $this->postJson(tenantApi('acme', '/categories'), ['name' => str_repeat('x', 101)])
        ->assertJsonValidationErrors(['name']);
});

it('makes slugs unique', function () {
    $acme = createTenant('acme');

    $slugs = $acme->run(fn () => [
        Category::create(['name' => 'Fresh Fruit'])->slug,
        Category::create(['name' => 'Fresh-Fruit'])->slug, // different name, same slug
    ]);

    expect($slugs)->toBe(['fresh-fruit', 'fresh-fruit-2']);
});

it('searches and paginates, sorted by name', function () {
    $acme = createTenant('acme');
    $acme->run(function () {
        foreach (['Zesty', 'Apples', 'Bakery'] as $name) {
            Category::factory()->create(['name' => $name]);
        }
        Category::factory()->count(15)->sequence(fn ($s) => ['name' => 'Misc '.str_pad((string) $s->index, 2, '0', STR_PAD_LEFT)])->create();
    });
    signInTenantUser($acme, UserRole::Cashier);

    $this->getJson(tenantApi('acme', '/categories'))
        ->assertJsonPath('meta.total', 18)
        ->assertJsonPath('meta.last_page', 2)
        ->assertJsonPath('data.0.name', 'Apples');

    $this->getJson(tenantApi('acme', '/categories?search=bak'))
        ->assertJsonPath('meta.total', 1)
        ->assertJsonPath('data.0.name', 'Bakery');
});

it("keeps each shop's categories separate", function () {
    $alpha = createTenant('alpha');
    createTenant('bravo');
    $alphaCategory = $alpha->run(fn () => Category::factory()->create(['name' => 'Alpha only']));

    signInTenantUser(\App\Models\Central\Tenant::find('bravo'));

    $this->getJson(tenantApi('bravo', '/categories'))->assertOk()->assertJsonPath('meta.total', 0);
    // Route model binding looks the id up in bravo's database, where it doesn't exist.
    $this->getJson(tenantApi('bravo', "/categories/{$alphaCategory->id}"))
        ->assertNotFound()
        ->assertExactJson(['message' => 'Not found.']);
});

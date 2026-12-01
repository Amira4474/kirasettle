<?php

use App\Models\User;
use Illuminate\Support\Facades\DB;

/*
| Tenant isolation is KiraSettle's most important guarantee: one shop must
| never see another shop's data. These tests grow with every milestone
| (sessions in M4, products and sales later).
*/

beforeEach(fn () => resetTenancy());
afterEach(fn () => resetTenancy());

it('keeps data written in one tenant invisible to another', function () {
    $alpha = createTenant('alpha');
    $bravo = createTenant('bravo');

    // $tenant->run() initialises tenancy, runs the callback, then ends tenancy.
    $alpha->run(fn () => User::factory()->create(['email' => 'owner@alpha.test']));

    // Each tenant also has its own first admin from provisioning, hence 2 vs 1.
    expect($alpha->run(fn () => User::count()))->toBe(2)
        ->and($bravo->run(fn () => User::count()))->toBe(1)
        ->and($bravo->run(fn () => User::where('email', 'owner@alpha.test')->exists()))->toBeFalse();
});

it('allows the same email in different tenants', function () {
    // Unique per tenant by construction: each tenant has its own users table.
    $alpha = createTenant('alpha');
    $bravo = createTenant('bravo');

    $alpha->run(fn () => User::factory()->create(['email' => 'manager@shop.test']));
    $bravo->run(fn () => User::factory()->create(['email' => 'manager@shop.test']));

    expect($alpha->run(fn () => User::where('email', 'manager@shop.test')->count()))->toBe(1)
        ->and($bravo->run(fn () => User::where('email', 'manager@shop.test')->count()))->toBe(1);
});

it('switches to the database of the tenant named by each request', function () {
    createTenant('alpha', 'Alpha Mart');
    createTenant('bravo', 'Bravo Mart');

    $this->getJson('http://alpha.localhost/api/v1/tenant')->assertJsonPath('data.name', 'Alpha Mart');
    expect(DB::connection()->getDatabaseName())->toBe('tenant_test_alpha');

    $this->getJson('http://bravo.localhost/api/v1/tenant')->assertJsonPath('data.name', 'Bravo Mart');
    expect(DB::connection()->getDatabaseName())->toBe('tenant_test_bravo');
});

it('leaves central requests on the central database', function () {
    createTenant('alpha');

    $this->getJson('http://localhost/api/v1/health')->assertOk();

    expect(DB::connection()->getDatabaseName())->toBe('kirasettle_testing');
});

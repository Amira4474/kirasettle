<?php

use App\Enums\StockMovementType;
use App\Enums\UserRole;
use App\Models\Product;
use App\Models\Sale;
use App\Models\StockMovement;
use Illuminate\Support\Str;

beforeEach(fn () => resetTenancy());
afterEach(fn () => resetTenancy());

/** POST a checkout to acme with a fresh (or given) idempotency key. */
function checkout(array $body, ?string $key = null)
{
    return test()->withHeader('Idempotency-Key', $key ?? (string) Str::uuid())
        ->postJson(tenantApi('acme', '/sales'), $body);
}

/** Two products with stock: Cola 3.20 × 10, Water 1.50 × 10. */
function stockedShop(): array
{
    $acme = createTenant('acme');
    [$cola, $water] = $acme->run(fn () => [
        Product::factory()->withStock(10)->create(['name' => 'Cola', 'sku' => 'COLA', 'price' => '3.20']),
        Product::factory()->withStock(10)->create(['name' => 'Water', 'sku' => 'WATER', 'price' => '1.50']),
    ]);

    return [$acme, $cola, $water];
}

it('completes a cash sale with exact totals, change and a receipt number', function () {
    [$acme, $cola, $water] = stockedShop();
    $cashier = signInTenantUser($acme, UserRole::Cashier);

    checkout([
        'items' => [['product_id' => $cola->id, 'quantity' => 3], ['product_id' => $water->id, 'quantity' => 2]],
        'payment_method' => 'cash',
        'amount_tendered' => '20',
        'discount' => '0.60',
    ])->assertCreated()
        ->assertJsonPath('data.subtotal', '12.60')        // 3 × 3.20 + 2 × 1.50
        ->assertJsonPath('data.discount_total', '0.60')
        ->assertJsonPath('data.total', '12.00')
        ->assertJsonPath('data.amount_tendered', '20.00')
        ->assertJsonPath('data.change_due', '8.00')
        ->assertJsonPath('data.items.0.product_name', 'Cola')
        ->assertJsonPath('data.items.0.line_total', '9.60')
        ->assertJsonPath('data.cashier.id', $cashier->id)
        ->assertJsonPath('data.receipt_no', 'KS-'.now()->format('Ymd').'-0001');
});

it('takes prices from the database, never from the request', function () {
    [$acme, $cola] = stockedShop();
    signInTenantUser($acme, UserRole::Cashier);

    checkout([
        'items' => [['product_id' => $cola->id, 'quantity' => 1, 'unit_price' => '0.01']], // tampered price
        'payment_method' => 'card',
        'total' => '0.01',
    ])->assertCreated()->assertJsonPath('data.total', '3.20');
});

it('decrements stock and records a sale movement linked to the sale', function () {
    [$acme, $cola] = stockedShop();
    signInTenantUser($acme, UserRole::Cashier);

    $saleId = checkout(['items' => [['product_id' => $cola->id, 'quantity' => 4]], 'payment_method' => 'card'])->json('data.id');

    $movement = $acme->run(fn () => StockMovement::sole());
    expect($acme->run(fn () => $cola->fresh()->stock_quantity))->toBe(6)
        ->and($movement->type)->toBe(StockMovementType::Sale)
        ->and($movement->quantity)->toBe(-4)
        ->and($movement->balance_after)->toBe(6)
        ->and($movement->reference_id)->toBe($saleId)
        ->and($movement->reference_type)->toBe(Sale::class);
});

it('keeps the receipt snapshot when the product changes later', function () {
    [$acme, $cola] = stockedShop();
    signInTenantUser($acme);
    $saleId = checkout(['items' => [['product_id' => $cola->id, 'quantity' => 1]], 'payment_method' => 'card'])->json('data.id');

    $acme->run(fn () => $cola->update(['name' => 'Cola Zero', 'price' => '9.99']));

    $this->getJson(tenantApi('acme', "/sales/{$saleId}"))
        ->assertJsonPath('data.items.0.product_name', 'Cola')
        ->assertJsonPath('data.items.0.unit_price', '3.20');
});

it('numbers receipts sequentially', function () {
    [$acme, $cola] = stockedShop();
    signInTenantUser($acme);

    $numbers = collect(range(1, 3))->map(fn () => checkout(['items' => [['product_id' => $cola->id, 'quantity' => 1]], 'payment_method' => 'card'])->json('data.receipt_no'));

    expect($numbers->map(fn ($n) => substr($n, -4))->all())->toBe(['0001', '0002', '0003']);
});

it('refuses the whole sale when one line has too little stock, changing nothing', function () {
    [$acme, $cola, $water] = stockedShop();
    signInTenantUser($acme);

    checkout([
        'items' => [['product_id' => $cola->id, 'quantity' => 2], ['product_id' => $water->id, 'quantity' => 11]],
        'payment_method' => 'card',
    ])->assertUnprocessable()->assertJsonValidationErrors(['items.1.quantity' => 'Only 10 of Water left']);

    expect($acme->run(fn () => [Sale::count(), StockMovement::count(), $cola->fresh()->stock_quantity]))->toBe([0, 0, 10]);
});

it('refuses inactive and archived products', function () {
    [$acme, $cola, $water] = stockedShop();
    $acme->run(function () use ($cola, $water) {
        $cola->update(['is_active' => false]);
        $water->delete();
    });
    signInTenantUser($acme);

    checkout(['items' => [['product_id' => $cola->id, 'quantity' => 1]], 'payment_method' => 'card'])
        ->assertJsonValidationErrors(['items.0.product_id' => 'no longer available']);
    checkout(['items' => [['product_id' => $water->id, 'quantity' => 1]], 'payment_method' => 'card'])
        ->assertJsonValidationErrors(['items.0.product_id']);
});

it('validates payment, discount and the cart', function () {
    [$acme, $cola] = stockedShop();
    signInTenantUser($acme);
    $line = [['product_id' => $cola->id, 'quantity' => 1]];

    checkout(['items' => $line, 'payment_method' => 'cash', 'amount_tendered' => '3.19'])
        ->assertJsonValidationErrors(['amount_tendered' => 'must cover the total']);
    checkout(['items' => $line, 'payment_method' => 'cash'])->assertJsonValidationErrors(['amount_tendered']);
    checkout(['items' => $line, 'payment_method' => 'card', 'discount' => '3.21'])
        ->assertJsonValidationErrors(['discount' => 'more than the subtotal']);
    checkout(['items' => [], 'payment_method' => 'card'])->assertJsonValidationErrors(['items' => 'cart is empty']);
    checkout(['items' => [...$line, ...$line], 'payment_method' => 'card'])->assertJsonValidationErrors(['items.0.product_id']);
    checkout(['items' => $line, 'payment_method' => 'bitcoin'])->assertJsonValidationErrors(['payment_method']);

    // withHeader() above persists for later requests in the same test: remove it explicitly.
    $this->withoutHeader('Idempotency-Key')->postJson(tenantApi('acme', '/sales'), ['items' => $line, 'payment_method' => 'card'])
        ->assertJsonValidationErrors(['idempotency_key' => 'Idempotency-Key']);
});

it('returns the same sale when a request is retried with the same idempotency key', function () {
    [$acme, $cola] = stockedShop();
    signInTenantUser($acme);
    $body = ['items' => [['product_id' => $cola->id, 'quantity' => 2]], 'payment_method' => 'card'];

    $first = checkout($body, 'cart-123')->assertCreated();
    $retry = checkout($body, 'cart-123')->assertOk(); // 200: nothing new created

    expect($retry->json('data.id'))->toBe($first->json('data.id'))
        ->and($acme->run(fn () => [Sale::count(), $cola->fresh()->stock_quantity]))->toBe([1, 8]);
});

it('shows a receipt to admins and to its own cashier only', function () {
    [$acme, $cola] = stockedShop();
    $siti = signInTenantUser($acme, UserRole::Cashier);
    $saleId = checkout(['items' => [['product_id' => $cola->id, 'quantity' => 1]], 'payment_method' => 'card'])->json('data.id');

    $this->getJson(tenantApi('acme', "/sales/{$saleId}"))->assertOk();

    signInTenantUser($acme, UserRole::Cashier); // another cashier
    $this->getJson(tenantApi('acme', "/sales/{$saleId}"))->assertForbidden();

    signInTenantUser($acme, UserRole::Admin);
    $this->getJson(tenantApi('acme', "/sales/{$saleId}"))->assertOk()->assertJsonPath('data.cashier.id', $siti->id);
});

it('finds active products by exact barcode or SKU for the scanner', function () {
    [$acme, $cola] = stockedShop();
    $acme->run(fn () => $cola->update(['barcode' => '9556001234567']));
    signInTenantUser($acme, UserRole::Cashier);

    $this->getJson(tenantApi('acme', '/products/lookup?code=9556001234567'))->assertOk()->assertJsonPath('data.name', 'Cola');
    $this->getJson(tenantApi('acme', '/products/lookup?code=water'))->assertOk()->assertJsonPath('data.name', 'Water'); // SKU, any case
    $this->getJson(tenantApi('acme', '/products/lookup?code=nope'))->assertNotFound()->assertJsonPath('code', 'product_not_found');
});

it('never sells the last unit twice when two checkouts happen at the same time', function () {
    // Two separate PROCESSES (pcntl_fork), each with its own MySQL connection,
    // try to buy the only unit simultaneously. The first to lock the product
    // holds the lock for 0.5 s; the second must wait, then find no stock.
    $acme = createTenant('acme');
    $product = $acme->run(fn () => Product::factory()->withStock(1)->create(['price' => '5.00']));
    $cashier = $acme->run(fn () => \App\Models\User::first());
    tenancy()->initialize($acme);

    $resultFiles = [];
    $pids = [];
    foreach ([1, 2] as $n) {
        $resultFiles[$n] = tempnam(sys_get_temp_dir(), "checkout{$n}_");
        $pid = pcntl_fork();

        if ($pid === 0) { // ---- child process ----
            // A brand-new connection: the inherited one is shared with the parent.
            config(['database.connections.fork' => config('database.connections.tenant')]);
            \Illuminate\Support\Facades\DB::setDefaultConnection('fork');
            \App\Services\CheckoutService::$afterLockingForTests = fn () => usleep(500_000);

            try {
                $sale = app(\App\Services\CheckoutService::class)->checkout(
                    $cashier, [['product_id' => $product->id, 'quantity' => 1]], \App\Enums\PaymentMethod::Card, null, '0', "race-{$n}",
                );
                file_put_contents($resultFiles[$n], "sold {$sale->receipt_no}");
            } catch (Throwable $e) {
                file_put_contents($resultFiles[$n], 'refused: '.$e->getMessage());
            }
            // Exit without running PHPUnit's shutdown code or closing the parent's connections.
            posix_kill(getmypid(), SIGKILL);
        }
        $pids[] = $pid;
    }

    foreach ($pids as $pid) {
        pcntl_waitpid($pid, $status);
    }
    $results = array_map(fn ($file) => tap(file_get_contents($file), fn () => unlink($file)), $resultFiles);

    expect(collect($results)->filter(fn ($r) => str_starts_with($r, 'sold'))->count())->toBe(1)
        ->and(collect($results)->filter(fn ($r) => str_starts_with($r, 'refused'))->count())->toBe(1)
        ->and(Sale::count())->toBe(1)
        ->and($product->fresh()->stock_quantity)->toBe(0)
        ->and(StockMovement::count())->toBe(1);
});

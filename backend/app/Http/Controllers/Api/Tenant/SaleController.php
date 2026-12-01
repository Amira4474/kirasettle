<?php

namespace App\Http\Controllers\Api\Tenant;

use App\Enums\PaymentMethod;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\CheckoutRequest;
use App\Http\Resources\SaleResource;
use App\Models\Sale;
use App\Services\CheckoutService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

class SaleController extends Controller
{
    /**
     * POST /api/v1/sales (checkout). 201 for a new sale; 200 when the
     * Idempotency-Key was already used, returning that earlier sale.
     */
    public function store(CheckoutRequest $request, CheckoutService $checkout): JsonResponse
    {
        Gate::authorize('create', Sale::class);

        $sale = $checkout->checkout(
            cashier: $request->user(),
            items: array_map(fn (array $item) => ['product_id' => (int) $item['product_id'], 'quantity' => (int) $item['quantity']], $request->validated('items')),
            paymentMethod: PaymentMethod::from($request->validated('payment_method')),
            amountTendered: $request->validated('amount_tendered'),
            discount: $request->validated('discount') ?? '0',
            idempotencyKey: $request->validated('idempotency_key'),
        );

        return (new SaleResource($sale->load(['items', 'user:id,name'])))
            ->response()
            ->setStatusCode($sale->wasRecentlyCreated ? 201 : 200);
    }

    /** GET /api/v1/sales/{sale}: a receipt. */
    public function show(Sale $sale): SaleResource
    {
        Gate::authorize('view', $sale);

        return new SaleResource($sale->load(['items', 'user:id,name']));
    }
}

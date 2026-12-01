<?php

namespace App\Http\Controllers\Api\Tenant;

use App\Enums\PaymentMethod;
use App\Enums\SaleStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\CheckoutRequest;
use App\Http\Requests\Tenant\VoidSaleRequest;
use App\Http\Resources\SaleResource;
use App\Models\Sale;
use App\Models\ShopSetting;
use App\Services\CheckoutService;
use App\Services\SaleVoidService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class SaleController extends Controller
{
    /**
     * GET /api/v1/sales?search=&status=&from=&to=&customer_id=&page=
     * Cashiers only ever see their own sales; the filter is applied here, not trusted to the client.
     * `from`/`to` are dates in the SHOP's timezone.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', Sale::class);

        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:50'],
            'status' => ['nullable', Rule::enum(SaleStatus::class)],
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:from'],
            'customer_id' => ['nullable', 'integer'],
        ]);
        $timezone = ShopSetting::current()->timezone;
        $user = $request->user();

        $sales = Sale::query()
            ->with(['user:id,name', 'customer:id,name'])
            ->unless($user->isAdmin(), fn ($query) => $query->where('user_id', $user->id))
            ->when($filters['search'] ?? null, fn ($query, $search) => $query->where('receipt_no', 'like', '%'.$search.'%'))
            ->when($filters['status'] ?? null, fn ($query, $status) => $query->where('status', $status))
            ->when($filters['customer_id'] ?? null, fn ($query, $id) => $query->where('customer_id', $id))
            // A shop-local day, converted to the UTC range stored in the database.
            ->when($filters['from'] ?? null, fn ($query, $from) => $query->where('created_at', '>=', Carbon::parse($from, $timezone)->startOfDay()->utc()))
            ->when($filters['to'] ?? null, fn ($query, $to) => $query->where('created_at', '<=', Carbon::parse($to, $timezone)->endOfDay()->utc()))
            ->latest()
            ->latest('id')
            ->paginate(20)
            ->withQueryString();

        return SaleResource::collection($sales);
    }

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
            customerId: $request->validated('customer_id'),
        );

        return (new SaleResource($this->loadReceipt($sale)))
            ->response()
            ->setStatusCode($sale->wasRecentlyCreated ? 201 : 200);
    }

    /** GET /api/v1/sales/{sale}: a receipt. */
    public function show(Sale $sale): SaleResource
    {
        Gate::authorize('view', $sale);

        return new SaleResource($this->loadReceipt($sale));
    }

    /** POST /api/v1/sales/{sale}/void  body: { reason } */
    public function void(VoidSaleRequest $request, Sale $sale, SaleVoidService $voids): SaleResource
    {
        Gate::authorize('void', $sale);

        return new SaleResource($this->loadReceipt($voids->void($sale, $request->user(), $request->validated('reason'))));
    }

    private function loadReceipt(Sale $sale): Sale
    {
        return $sale->load(['items', 'user:id,name', 'customer:id,name', 'voidedBy:id,name']);
    }
}

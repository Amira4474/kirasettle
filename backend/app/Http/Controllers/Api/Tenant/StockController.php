<?php

namespace App\Http\Controllers\Api\Tenant;

use App\Enums\StockMovementType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\StockAdjustmentRequest;
use App\Http\Requests\Tenant\StockInRequest;
use App\Http\Resources\ProductResource;
use App\Http\Resources\StockMovementResource;
use App\Models\Product;
use App\Models\StockMovement;
use App\Services\StockService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

/** Inventory: the stock ledger and the two manual ways to change stock. */
class StockController extends Controller
{
    public function __construct(private readonly StockService $stock) {}

    /** GET /api/v1/stock-movements?product_id=&type=&page= (newest first) */
    public function index(Request $request): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', StockMovement::class);

        $filters = $request->validate([
            'product_id' => ['nullable', 'integer'],
            'type' => ['nullable', Rule::enum(StockMovementType::class)],
        ]);

        $movements = StockMovement::query()
            ->with(['product:id,name,sku', 'user:id,name'])
            ->when($filters['product_id'] ?? null, fn ($query, $id) => $query->where('product_id', $id))
            ->when($filters['type'] ?? null, fn ($query, $type) => $query->where('type', $type))
            ->latest('created_at')
            ->latest('id') // same second: newest id first
            ->paginate(20)
            ->withQueryString();

        return StockMovementResource::collection($movements);
    }

    /** POST /api/v1/products/{product}/stock-in */
    public function stockIn(StockInRequest $request, Product $product): JsonResponse
    {
        Gate::authorize('create', StockMovement::class);

        $movement = $this->stock->stockIn($product, $request->integer('quantity'), $request->user(), $request->validated('note'));

        return $this->created($movement, $product);
    }

    /** POST /api/v1/products/{product}/adjustments */
    public function adjust(StockAdjustmentRequest $request, Product $product): JsonResponse
    {
        Gate::authorize('create', StockMovement::class);

        $movement = $this->stock->adjust($product, $request->integer('quantity'), $request->user(), $request->validated('reason'));

        return $this->created($movement, $product);
    }

    /** 201 with the new ledger entry and the product's updated stock. */
    private function created(StockMovement $movement, Product $product): JsonResponse
    {
        return (new StockMovementResource($movement->load(['product:id,name,sku', 'user:id,name'])))
            ->additional(['product' => new ProductResource($product->load('category:id,name'))])
            ->response()
            ->setStatusCode(201);
    }
}

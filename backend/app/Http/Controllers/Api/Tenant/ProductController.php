<?php

namespace App\Http\Controllers\Api\Tenant;

use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\ProductRequest;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

/** The shop's product catalogue. Policies: App\Policies\ProductPolicy. */
class ProductController extends Controller
{
    /** GET /api/v1/products?search=&category_id=&status=active|inactive&low_stock=1&page= */
    public function index(Request $request): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', Product::class);

        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'category_id' => ['nullable', 'integer'],
            'status' => ['nullable', 'in:active,inactive'],
            'low_stock' => ['nullable', 'boolean'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'], // the POS grid shows more per page
        ]);
        $search = trim($filters['search'] ?? '');

        $products = Product::query()
            ->with('category:id,name') // eager loading: 2 queries total instead of 1 + one per product
            ->when($search !== '', fn ($query) => $query->where(fn ($q) => $q
                ->where('name', 'like', "%{$search}%")
                ->orWhere('sku', 'like', "%{$search}%")
                ->orWhere('barcode', $search))) // barcodes are scanned whole: exact match
            ->when($filters['category_id'] ?? null, fn ($query, $id) => $query->where('category_id', $id))
            ->when(($filters['status'] ?? null) === 'active', fn ($query) => $query->where('is_active', true))
            ->when(($filters['status'] ?? null) === 'inactive', fn ($query) => $query->where('is_active', false))
            ->when($request->boolean('low_stock'), fn ($query) => $query->whereColumn('stock_quantity', '<=', 'reorder_level'))
            ->orderBy('name')
            ->paginate($filters['per_page'] ?? 15)
            ->withQueryString();

        return ProductResource::collection($products);
    }

    /**
     * GET /api/v1/products/lookup?code= : exact SKU or barcode, active products
     * only. Used by the POS barcode field: a scanner "types" the code + Enter.
     */
    public function lookup(Request $request): ProductResource|JsonResponse
    {
        Gate::authorize('viewAny', Product::class);
        $code = trim($request->validate(['code' => ['required', 'string', 'max:64']])['code']);

        $product = Product::query()
            ->with('category:id,name')
            ->where('is_active', true)
            ->where(fn ($query) => $query->where('barcode', $code)->orWhere('sku', strtoupper($code)))
            ->first();

        return $product
            ? new ProductResource($product)
            : response()->json(['message' => "No active product with code \"{$code}\".", 'code' => 'product_not_found'], 404);
    }

    /** POST /api/v1/products (stock starts at 0; it changes through stock movements) */
    public function store(ProductRequest $request): JsonResponse
    {
        Gate::authorize('create', Product::class);

        $product = Product::create($request->validated())->load('category:id,name');

        return (new ProductResource($product))->response()->setStatusCode(201);
    }

    /** GET /api/v1/products/{product} */
    public function show(Product $product): ProductResource
    {
        Gate::authorize('view', $product);

        return new ProductResource($product->load('category:id,name'));
    }

    /** PUT /api/v1/products/{product} */
    public function update(ProductRequest $request, Product $product): ProductResource
    {
        Gate::authorize('update', $product);

        $product->update($request->validated());

        return new ProductResource($product->load('category:id,name'));
    }

    /** DELETE /api/v1/products/{product}: archives (soft-deletes) the product. */
    public function destroy(Product $product): Response
    {
        Gate::authorize('delete', $product);

        $product->delete();

        return response()->noContent();
    }
}

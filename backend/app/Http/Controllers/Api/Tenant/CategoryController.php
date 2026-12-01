<?php

namespace App\Http\Controllers\Api\Tenant;

use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\CategoryRequest;
use App\Http\Resources\CategoryResource;
use App\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

/**
 * Categories of the current shop (tenant database).
 *
 * Every action asks CategoryPolicy first. Gate::authorize() throws an
 * AuthorizationException when the policy says no, which Laravel turns into
 * a 403 JSON response. The frontend hiding buttons from cashiers is only
 * convenience; this is the actual protection.
 */
class CategoryController extends Controller
{
    /** GET /api/v1/categories?search=&page= */
    public function index(Request $request): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', Category::class);

        $search = $request->string('search')->trim()->toString();

        $categories = Category::query()
            ->when($search !== '', fn ($query) => $query->where('name', 'like', "%{$search}%"))
            ->orderBy('name')
            // per_page lets the product form load all categories for its dropdown (max 100).
            ->paginate(min(max($request->integer('per_page', 15), 1), 100))
            ->withQueryString();

        return CategoryResource::collection($categories);
    }

    /** POST /api/v1/categories */
    public function store(CategoryRequest $request): JsonResponse
    {
        Gate::authorize('create', Category::class);

        $category = Category::create($request->validated());

        return (new CategoryResource($category))->response()->setStatusCode(201);
    }

    /** GET /api/v1/categories/{category} */
    public function show(Category $category): CategoryResource
    {
        Gate::authorize('view', $category);

        return new CategoryResource($category);
    }

    /** PUT /api/v1/categories/{category} */
    public function update(CategoryRequest $request, Category $category): CategoryResource
    {
        Gate::authorize('update', $category);

        $category->update($request->validated());

        return new CategoryResource($category);
    }

    /** DELETE /api/v1/categories/{category} */
    public function destroy(Category $category): Response|JsonResponse
    {
        Gate::authorize('delete', $category);

        // Archived products still reference the category, so they count too.
        if ($category->products()->withTrashed()->exists()) {
            return response()->json([
                'message' => 'This category still has products. Move them to another category first.',
                'code' => 'category_has_products',
            ], 409);
        }

        $category->delete();

        return response()->noContent();
    }
}

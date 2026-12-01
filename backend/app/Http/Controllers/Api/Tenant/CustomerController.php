<?php

namespace App\Http\Controllers\Api\Tenant;

use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\CustomerRequest;
use App\Http\Resources\CustomerResource;
use App\Models\Customer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

class CustomerController extends Controller
{
    /** GET /api/v1/customers?search=&page=&per_page= (search: name, phone or email) */
    public function index(Request $request): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', Customer::class);
        $search = $request->string('search')->trim()->toString();

        $customers = Customer::query()
            ->withCount('sales')
            ->when($search !== '', fn ($query) => $query->where(fn ($q) => $q
                ->where('name', 'like', "%{$search}%")
                ->orWhere('phone', 'like', "%{$search}%")
                ->orWhere('email', 'like', "%{$search}%")))
            ->orderBy('name')
            ->paginate(min(max($request->integer('per_page', 15), 1), 50))
            ->withQueryString();

        return CustomerResource::collection($customers);
    }

    public function store(CustomerRequest $request): JsonResponse
    {
        Gate::authorize('create', Customer::class);

        return (new CustomerResource(Customer::create($request->validated())))->response()->setStatusCode(201);
    }

    public function show(Customer $customer): CustomerResource
    {
        Gate::authorize('view', $customer);

        return new CustomerResource($customer->loadCount('sales'));
    }

    public function update(CustomerRequest $request, Customer $customer): CustomerResource
    {
        Gate::authorize('update', $customer);
        $customer->update($request->validated());

        return new CustomerResource($customer->loadCount('sales'));
    }

    public function destroy(Customer $customer): Response|JsonResponse
    {
        Gate::authorize('delete', $customer);

        if ($customer->sales()->exists()) {
            return response()->json([
                'message' => 'This customer has sales on record and cannot be deleted.',
                'code' => 'customer_has_sales',
            ], 409);
        }

        $customer->delete();

        return response()->noContent();
    }
}

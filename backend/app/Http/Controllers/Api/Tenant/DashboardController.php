<?php

namespace App\Http\Controllers\Api\Tenant;

use App\Enums\SaleStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\SaleResource;
use App\Models\Product;
use App\Models\Sale;
use App\Services\SalesAnalytics;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    /**
     * GET /api/v1/dashboard/summary
     * Admins see the whole shop; cashiers see their own sales (stock alerts are shared).
     */
    public function __invoke(Request $request, SalesAnalytics $analytics): JsonResponse
    {
        $user = $request->user();
        $cashierId = $user->isAdmin() ? null : $user->id;
        $today = $analytics->today();

        $lowStock = Product::query()
            ->where('is_active', true)
            ->whereColumn('stock_quantity', '<=', 'reorder_level');

        return response()->json(['data' => [
            'scope' => $cashierId ? 'own' : 'shop',
            'timezone' => $analytics->timezone(),
            'today' => $analytics->totals($today, $today, $cashierId),
            'last_7_days' => $analytics->byDay($today->subDays(6), $today, $cashierId),
            'low_stock' => [
                'count' => (clone $lowStock)->count(),
                'products' => (clone $lowStock)->orderBy('stock_quantity')->orderBy('name')->limit(5)
                    ->get(['id', 'name', 'sku', 'stock_quantity', 'reorder_level']),
            ],
            'recent_sales' => SaleResource::collection(
                Sale::query()
                    ->with(['user:id,name', 'customer:id,name'])
                    ->where('status', SaleStatus::Completed)
                    ->when($cashierId, fn ($query, $id) => $query->where('user_id', $id))
                    ->latest()->latest('id')->limit(5)->get()
            ),
        ]]);
    }
}

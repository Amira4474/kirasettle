<?php

namespace App\Services;

use App\Enums\SaleStatus;
use App\Models\Sale;
use App\Models\ShopSetting;
use Carbon\CarbonImmutable;
use Carbon\CarbonPeriod;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

/**
 * Sales figures for the dashboard and the reports.
 *
 * Rules shared by every number here:
 *  - only COMPLETED sales count (voided sales are not revenue);
 *  - "a day" is a day in the SHOP's timezone, so a sale at 00:30 in Kuala
 *    Lumpur counts for that date, not the previous UTC date;
 *  - money is summed by MySQL on DECIMAL columns (exact) and returned as
 *    decimal strings, never floats;
 *  - $cashierId limits the figures to one cashier's own sales.
 */
class SalesAnalytics
{
    private string $timezone;

    public function __construct()
    {
        $this->timezone = ShopSetting::current()->timezone;
    }

    public function timezone(): string
    {
        return $this->timezone;
    }

    /** Today, in the shop's timezone. */
    public function today(): CarbonImmutable
    {
        return CarbonImmutable::now($this->timezone)->startOfDay();
    }

    /**
     * Totals for one shop-local date range (inclusive).
     *
     * revenue = what customers paid (after discounts) = gross_sales - discounts.
     * Product and category rows add up line totals, i.e. gross_sales: a sale's
     * discount is not split across its lines.
     *
     * @return array{transactions: int, gross_sales: string, discounts: string, revenue: string, items_sold: int, average_sale: string}
     */
    public function totals(CarbonImmutable $from, CarbonImmutable $to, ?int $cashierId = null): array
    {
        $sales = $this->completedSales($from, $to, $cashierId);
        $row = (clone $sales)->selectRaw('COUNT(*) AS transactions, COALESCE(SUM(subtotal), 0) AS gross_sales, COALESCE(SUM(discount_total), 0) AS discounts, COALESCE(SUM(total), 0) AS revenue')->first();
        $itemsSold = (int) DB::table('sale_items')->whereIn('sale_id', (clone $sales)->select('id'))->sum('quantity');

        $transactions = (int) $row->transactions;
        $revenue = $this->money($row->revenue);

        return [
            'transactions' => $transactions,
            'gross_sales' => $this->money($row->gross_sales),
            'discounts' => $this->money($row->discounts),
            'revenue' => $revenue,
            'items_sold' => $itemsSold,
            'average_sale' => $transactions > 0 ? bcdiv($revenue, (string) $transactions, 2) : '0.00',
        ];
    }

    /**
     * One row per shop-local day in the range, including days without sales.
     *
     * @return list<array{date: string, transactions: int, items_sold: int, revenue: string}>
     */
    public function byDay(CarbonImmutable $from, CarbonImmutable $to, ?int $cashierId = null): array
    {
        // CONVERT_TZ turns the stored UTC timestamp into shop-local time before
        // taking the DATE. (Needs MySQL's timezone tables, loaded in the Docker image.)
        $localDate = "DATE(CONVERT_TZ(sales.created_at, '+00:00', ?))";

        $rows = $this->completedSales($from, $to, $cashierId)
            ->leftJoinSub(
                DB::table('sale_items')->selectRaw('sale_id, SUM(quantity) AS qty')->groupBy('sale_id'),
                'items',
                'items.sale_id',
                '=',
                'sales.id',
            )
            ->selectRaw("{$localDate} AS day, COUNT(*) AS transactions, COALESCE(SUM(items.qty), 0) AS items_sold, SUM(sales.total) AS revenue", [$this->timezone])
            // Group by the alias: repeating the expression with its own `?` placeholder
            // would fail MySQL's ONLY_FULL_GROUP_BY check (it can't prove the two match).
            ->groupBy('day')
            ->get()
            ->keyBy('day');

        // Fill the gaps: a chart of "sales per day" must show the quiet days as 0.
        $days = [];
        foreach (CarbonPeriod::create($from, $to) as $day) {
            $row = $rows->get($day->toDateString());
            $days[] = [
                'date' => $day->toDateString(),
                'transactions' => (int) ($row->transactions ?? 0),
                'items_sold' => (int) ($row->items_sold ?? 0),
                'revenue' => $this->money($row->revenue ?? '0'),
            ];
        }

        return $days;
    }

    /**
     * Products ranked by revenue. Names come from the sale snapshots, so
     * renamed or archived products still appear as they were sold.
     *
     * @return list<array{product_id: int, name: string, sku: string, quantity: int, revenue: string}>
     */
    public function byProduct(CarbonImmutable $from, CarbonImmutable $to): array
    {
        return $this->itemsOfCompletedSales($from, $to)
            ->selectRaw('sale_items.product_id, MAX(sale_items.product_name) AS name, MAX(sale_items.sku) AS sku, SUM(sale_items.quantity) AS quantity, SUM(sale_items.line_total) AS revenue')
            ->groupBy('sale_items.product_id')
            ->orderByDesc('revenue')
            ->get()
            ->map(fn ($row) => [
                'product_id' => (int) $row->product_id,
                'name' => $row->name,
                'sku' => $row->sku,
                'quantity' => (int) $row->quantity,
                'revenue' => $this->money($row->revenue),
            ])
            ->all();
    }

    /** @return list<array{category_id: int, name: string, quantity: int, revenue: string}> */
    public function byCategory(CarbonImmutable $from, CarbonImmutable $to): array
    {
        return $this->itemsOfCompletedSales($from, $to)
            // A query-builder join ignores soft deletes: archived products still count.
            ->join('products', 'products.id', '=', 'sale_items.product_id')
            ->join('categories', 'categories.id', '=', 'products.category_id')
            ->selectRaw('categories.id AS category_id, categories.name AS name, SUM(sale_items.quantity) AS quantity, SUM(sale_items.line_total) AS revenue')
            ->groupBy('categories.id', 'categories.name')
            ->orderByDesc('revenue')
            ->get()
            ->map(fn ($row) => [
                'category_id' => (int) $row->category_id,
                'name' => $row->name,
                'quantity' => (int) $row->quantity,
                'revenue' => $this->money($row->revenue),
            ])
            ->all();
    }

    /** Completed sales whose shop-local date is in [from, to], as a plain query. */
    private function completedSales(CarbonImmutable $from, CarbonImmutable $to, ?int $cashierId): Builder
    {
        return DB::table('sales')
            ->where('sales.status', SaleStatus::Completed->value)
            ->whereBetween('sales.created_at', [
                $from->setTimezone($this->timezone)->startOfDay()->utc(),
                $to->setTimezone($this->timezone)->endOfDay()->utc(),
            ])
            ->when($cashierId, fn (Builder $query, int $id) => $query->where('sales.user_id', $id));
    }

    private function itemsOfCompletedSales(CarbonImmutable $from, CarbonImmutable $to): Builder
    {
        return DB::table('sale_items')->whereIn('sale_items.sale_id', $this->completedSales($from, $to, null)->select('sales.id'));
    }

    /** MySQL returns DECIMAL sums as strings; normalise to two decimals ("0.00"). */
    private function money(string|int|float|null $value): string
    {
        return bcadd((string) ($value ?? '0'), '0', 2);
    }
}

<?php

namespace App\Http\Controllers\Api\Tenant;

use App\Http\Controllers\Controller;
use App\Services\SalesAnalytics;
use App\Support\CsvCell;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** Sales reports for shop admins: JSON for the screen, CSV for spreadsheets. */
class ReportController extends Controller
{
    /** CSV columns per grouping: [header, row key]. */
    private const COLUMNS = [
        'day' => [['Date', 'date'], ['Transactions', 'transactions'], ['Items sold', 'items_sold'], ['Revenue', 'revenue']],
        // Per product/category: line totals BEFORE sale-level discounts (see SalesAnalytics::totals).
        'product' => [['Product', 'name'], ['SKU', 'sku'], ['Quantity', 'quantity'], ['Sales before discounts', 'revenue']],
        'category' => [['Category', 'name'], ['Quantity', 'quantity'], ['Sales before discounts', 'revenue']],
    ];

    /** GET /api/v1/reports/sales?from=YYYY-MM-DD&to=YYYY-MM-DD&group_by=day|product|category */
    public function sales(Request $request, SalesAnalytics $analytics): JsonResponse
    {
        [$from, $to, $groupBy] = $this->parameters($request, $analytics);

        return response()->json([
            'data' => $this->rows($analytics, $groupBy, $from, $to),
            'meta' => [
                'from' => $from->toDateString(),
                'to' => $to->toDateString(),
                'group_by' => $groupBy,
                'totals' => $analytics->totals($from, $to),
            ],
        ]);
    }

    /** GET /api/v1/reports/sales/export?… : the same report as a CSV download. */
    public function export(Request $request, SalesAnalytics $analytics): StreamedResponse
    {
        [$from, $to, $groupBy] = $this->parameters($request, $analytics);
        $rows = $this->rows($analytics, $groupBy, $from, $to);
        $columns = self::COLUMNS[$groupBy];
        $filename = "sales-by-{$groupBy}-{$from->toDateString()}-to-{$to->toDateString()}.csv";

        // streamDownload writes rows straight to the response instead of
        // building the whole file in memory first.
        return response()->streamDownload(function () use ($rows, $columns) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF"); // UTF-8 byte order mark: Excel then shows non-ASCII names correctly
            fputcsv($out, array_column($columns, 0), escape: '');
            foreach ($rows as $row) {
                fputcsv($out, array_map(fn ($column) => CsvCell::safe($row[$column[1]]), $columns), escape: '');
            }
            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /** @return array{0: CarbonImmutable, 1: CarbonImmutable, 2: string} */
    private function parameters(Request $request, SalesAnalytics $analytics): array
    {
        Gate::authorize('view-reports');

        $validated = $request->validate([
            'from' => ['required', 'date_format:Y-m-d'],
            'to' => ['required', 'date_format:Y-m-d', 'after_or_equal:from'],
            'group_by' => ['required', 'in:day,product,category'],
        ]);

        $from = CarbonImmutable::parse($validated['from'], $analytics->timezone());
        $to = CarbonImmutable::parse($validated['to'], $analytics->timezone());

        // A year at most: keeps "by day" responses and exports a sensible size.
        if ($from->diffInDays($to) > 366) {
            abort(response()->json([
                'message' => 'Choose a range of at most one year.',
                'errors' => ['to' => ['Choose a range of at most one year.']],
            ], 422));
        }

        return [$from, $to, $validated['group_by']];
    }

    /** @return list<array<string, mixed>> */
    private function rows(SalesAnalytics $analytics, string $groupBy, CarbonImmutable $from, CarbonImmutable $to): array
    {
        return match ($groupBy) {
            'day' => $analytics->byDay($from, $to),
            'product' => $analytics->byProduct($from, $to),
            'category' => $analytics->byCategory($from, $to),
        };
    }
}

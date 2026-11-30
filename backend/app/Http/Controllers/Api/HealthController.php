<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * GET /api/v1/health
 *
 * Reports whether the API is up and can reach its database. Used by the
 * React app in Milestone 1 to prove the whole stack is wired together,
 * and later by monitoring.
 *
 * A single-action ("invokable") controller: one route, one __invoke method.
 */
class HealthController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $databaseOk = $this->databaseIsReachable();

        return response()->json([
            'status' => $databaseOk ? 'ok' : 'degraded',
            'app' => config('app.name'),
            'environment' => app()->environment(),
            'checks' => [
                'database' => $databaseOk ? 'ok' : 'unreachable',
            ],
            'timestamp' => now()->toIso8601String(),
        ], $databaseOk ? 200 : 503);
    }

    private function databaseIsReachable(): bool
    {
        try {
            DB::connection()->getPdo();

            return true;
        } catch (Throwable $e) {
            // Log the detail for developers; never send connection errors
            // (hostnames, usernames) to the browser.
            Log::warning('Health check: database unreachable', ['error' => $e->getMessage()]);

            return false;
        }
    }
}

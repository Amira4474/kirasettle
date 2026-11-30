<?php

use App\Http\Controllers\Api\HealthController;
use Illuminate\Support\Facades\Route;

/*
| API routes. Laravel prefixes everything in this file with /api and applies
| the "api" middleware group (stateless for now; Sanctum's stateful SPA
| middleware is added in Milestone 4).
|
| Versioning the URL (/api/v1) lets a future v2 coexist without breaking the SPA.
*/

Route::prefix('v1')->group(function () {
    Route::get('/health', HealthController::class)->name('api.v1.health');
});

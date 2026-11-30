<?php

use Illuminate\Support\Facades\Route;

/*
| KiraSettle's UI is the React SPA in frontend/, so Laravel serves no pages.
| nginx only forwards /api, /sanctum and /up to Laravel; this route exists
| for anyone hitting PHP directly (e.g. `php artisan serve`).
*/

Route::get('/', fn () => response()->json(['app' => config('app.name'), 'api' => '/api/v1']));

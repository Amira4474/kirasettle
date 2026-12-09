<?php

namespace App\Providers;

use App\Contracts\TenantSchemaInstaller;
use App\Models\User;
use App\Services\Platform\MigrationSchemaInstaller;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        // "Whenever something needs a TenantSchemaInstaller, give it this one."
        // The test suite swaps in a faster implementation (tests/Support).
        $this->app->bind(TenantSchemaInstaller::class, MigrationSchemaInstaller::class);
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // A Gate ability without a model: "may this user see reports?".
        // Policies group rules per model; Gate::define suits one-off permissions.
        Gate::define('view-reports', fn (User $user): bool => $user->isAdmin());

        // Changing a password checks the current one: limit guessing. Keyed by
        // host + user id, since user ids repeat across tenant databases.
        RateLimiter::for('password-change', fn (Request $request) => Limit::perMinute(6)
            ->by($request->getHost().'|'.$request->user()?->getAuthIdentifier()));
    }
}

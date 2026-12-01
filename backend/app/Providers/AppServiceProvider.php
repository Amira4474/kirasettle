<?php

namespace App\Providers;

use App\Models\User;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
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
        //
    }
}

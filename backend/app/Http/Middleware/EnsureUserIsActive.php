<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * Signs out an account that was deactivated, on its very next request.
 * Without this, deactivation would only block NEW logins, and an open
 * session could keep working until it expired.
 *
 * Tenant staff: EnsureUserIsActive::class (guard "web").
 * Platform admins: EnsureUserIsActive::class.':platform'.
 */
class EnsureUserIsActive
{
    public function handle(Request $request, Closure $next, string $guard = 'web'): Response
    {
        $user = Auth::guard($guard)->user();

        if ($user && ! $user->is_active) {
            Auth::guard($guard)->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return response()->json(['message' => 'Your account has been deactivated.', 'code' => 'account_deactivated'], 401);
        }

        return $next($request);
    }
}

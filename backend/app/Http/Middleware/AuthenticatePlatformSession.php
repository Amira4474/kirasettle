<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Auth\SessionGuard;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * Signs a platform admin out of a session when their password has changed
 * since that session last saw it (changed by themselves on another device,
 * or reset by another admin).
 *
 * The tenant routes get this from Sanctum's AuthenticateSession, which only
 * checks the guards in config('sanctum.guard') ("web"). This is the same
 * check for the "platform" guard.
 */
class AuthenticatePlatformSession
{
    private const GUARD = 'platform';

    private const SESSION_KEY = 'password_hash_platform';

    public function handle(Request $request, Closure $next): Response
    {
        /** @var SessionGuard $guard */
        $guard = Auth::guard(self::GUARD);
        $admin = $guard->user();

        if (! $request->hasSession() || ! $admin) {
            return $next($request);
        }

        $stored = $request->session()->get(self::SESSION_KEY);
        if ($stored !== null && ! hash_equals($guard->hashPasswordForCookie($admin->getAuthPassword()), $stored)) {
            $guard->logoutCurrentDevice();
            $request->session()->flush();

            throw new AuthenticationException('Unauthenticated.', [self::GUARD]);
        }

        return tap($next($request), function () use ($request, $guard) {
            // Remember the hash this session is valid for. After a password change
            // in THIS session, that is the new hash, so this session stays signed in.
            if ($guard->hasUser()) {
                $request->session()->put(self::SESSION_KEY, $guard->hashPasswordForCookie($guard->user()->getAuthPassword()));
            }
        });
    }
}

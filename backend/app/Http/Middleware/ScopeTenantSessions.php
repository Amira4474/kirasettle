<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Stancl\Tenancy\Middleware\ScopeSessions;
use Symfony\Component\HttpFoundation\Response;

/**
 * Binds a session to the tenant it was created on.
 *
 * Session cookies are already host-only (acme.localhost's cookie is never sent
 * to bravo.localhost), but a cookie can still be copied by hand. stancl's
 * ScopeSessions stores the tenant id in the session on first use and answers
 * 403 if that session is later presented to a different tenant. Without it,
 * "logged in as user #5" on one shop would mean user #5 of another shop.
 *
 * This subclass only skips requests that have no session at all (stateless
 * API calls without an Origin/Referer from our SPA), where the parent would crash.
 */
class ScopeTenantSessions extends ScopeSessions
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->hasSession()) {
            return $next($request);
        }

        return parent::handle($request, $next);
    }
}

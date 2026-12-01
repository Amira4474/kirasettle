<?php

namespace App\Http\Controllers\Api\Tenant;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Resources\UserResource;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;

/**
 * Login / logout / current user for tenant staff ({tenant}.localhost).
 * Runs inside the tenant's database; the "web" guard reads tenant users.
 */
class AuthController extends Controller
{
    private const GUARD = 'web';

    /** POST /api/v1/auth/login */
    public function login(LoginRequest $request): UserResource
    {
        $request->authenticate(self::GUARD, 'tenant:'.tenant()->getTenantKey());

        // New session id after login prevents session fixation attacks.
        $request->session()->regenerate();

        return new UserResource(Auth::guard(self::GUARD)->user());
    }

    /** GET /api/v1/auth/me (authenticated) */
    public function me(Request $request): UserResource
    {
        return new UserResource($request->user(self::GUARD));
    }

    /** POST /api/v1/auth/logout (authenticated) */
    public function logout(Request $request): Response
    {
        Auth::guard(self::GUARD)->logout();

        // Destroy the session and issue a fresh CSRF token.
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->noContent();
    }
}

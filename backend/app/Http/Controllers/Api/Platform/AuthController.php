<?php

namespace App\Http\Controllers\Api\Platform;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\UpdatePasswordRequest;
use App\Http\Resources\PlatformAdminResource;
use App\Services\Platform\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;

/**
 * Login / logout / current admin for the platform console (admin.localhost).
 * Uses the central database and the separate "platform" guard.
 */
class AuthController extends Controller
{
    private const GUARD = 'platform';

    /** POST /api/v1/platform/auth/login */
    public function login(LoginRequest $request, AuditLogger $audit): PlatformAdminResource
    {
        $request->authenticate(self::GUARD, 'platform');

        $request->session()->regenerate();
        $audit->record('auth.login');

        return new PlatformAdminResource(Auth::guard(self::GUARD)->user());
    }

    /** GET /api/v1/platform/auth/me (authenticated) */
    public function me(Request $request): PlatformAdminResource
    {
        return new PlatformAdminResource($request->user(self::GUARD));
    }

    /** PUT /api/v1/platform/auth/password (authenticated): change your own password. */
    public function updatePassword(UpdatePasswordRequest $request, AuditLogger $audit): Response
    {
        $request->user(self::GUARD)->update(['password' => $request->validated('password')]);
        $request->session()->regenerate();
        $audit->record('auth.password_changed');

        return response()->noContent();
    }

    /** POST /api/v1/platform/auth/logout (authenticated) */
    public function logout(Request $request, AuditLogger $audit): Response
    {
        $audit->record('auth.logout'); // before logout, while we still know who it is
        Auth::guard(self::GUARD)->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->noContent();
    }
}

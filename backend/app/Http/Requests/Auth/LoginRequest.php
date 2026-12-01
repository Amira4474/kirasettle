<?php

namespace App\Http\Requests\Auth;

use Illuminate\Auth\Events\Lockout;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Email + password login, shared by the tenant app and the platform console.
 * Each caller passes its own guard ("web" or "platform") and throttle scope.
 */
class LoginRequest extends FormRequest
{
    /** Failed attempts allowed per email + IP + scope, per minute. */
    public const MAX_ATTEMPTS = 5;

    public function authorize(): bool
    {
        return true; // anyone may try to log in
    }

    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        return [
            'email' => ['required', 'string', 'email', 'max:255'],
            'password' => ['required', 'string'],
        ];
    }

    /**
     * Logs the user in on the given guard, or throws.
     *
     * @param  string  $throttleScope  e.g. "tenant:acme" or "platform". The cache is
     *                                 shared by all tenants (central DB), so the key
     *                                 must say which shop the attempts belong to.
     *
     * @throws ValidationException 422 wrong credentials / 429 too many attempts
     */
    public function authenticate(string $guard, string $throttleScope): void
    {
        // Login only makes sense with a browser session (cookie). Sanctum starts one
        // only for requests from our SPA, identified by their Origin/Referer header.
        if (! $this->hasSession()) {
            throw new HttpResponseException(response()->json([
                'message' => 'Sign-in requires a browser session.',
                'code' => 'session_required',
            ], 400));
        }

        $key = $this->throttleKey($throttleScope);

        if (RateLimiter::tooManyAttempts($key, self::MAX_ATTEMPTS)) {
            event(new Lockout($this));
            $seconds = RateLimiter::availableIn($key);

            throw ValidationException::withMessages([
                'email' => trans('auth.throttle', ['seconds' => $seconds, 'minutes' => ceil($seconds / 60)]),
            ])->status(429);
        }

        // Extra conditions besides the password become WHERE clauses:
        // deactivated accounts simply don't match.
        $credentials = [...$this->only('email', 'password'), 'is_active' => true];

        if (! Auth::guard($guard)->attempt($credentials)) {
            RateLimiter::hit($key, 60);

            // One generic message for unknown email, wrong password and deactivated
            // account, so the form never reveals which accounts exist.
            throw ValidationException::withMessages(['email' => trans('auth.failed')]);
        }

        RateLimiter::clear($key);
    }

    private function throttleKey(string $scope): string
    {
        return 'login|'.$scope.'|'.Str::transliterate(Str::lower($this->string('email'))).'|'.$this->ip();
    }
}

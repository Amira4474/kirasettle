<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * Validates a tenant ID (its subdomain slug, e.g. "acme-mart").
 *
 * SECURITY: the ID becomes part of a MySQL database name, and stancl puts that
 * name into CREATE/DROP DATABASE statements as-is. This strict whitelist is what
 * keeps those statements safe, so every path that creates a tenant must use it.
 *
 * Mirrors frontend/src/app/appContext.ts (TENANT_SLUG_PATTERN, reserved names).
 */
class TenantId implements ValidationRule
{
    /** "tenant_" (7) + 50 + safety margin stays under MySQL's 64-character limit. */
    public const MAX_LENGTH = 50;

    /** Lowercase letters, digits, hyphens; no leading/trailing hyphen; 1–50 chars. */
    public const PATTERN = '/^[a-z0-9](?:[a-z0-9-]{0,48}[a-z0-9])?$/';

    /** Subdomains used by the platform itself. */
    public const RESERVED = ['admin', 'www', 'api', 'app', 'mail', 'static'];

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value) || preg_match(self::PATTERN, $value) !== 1) {
            $fail('The :attribute must be 1–50 lowercase letters, numbers or hyphens, and cannot start or end with a hyphen.');

            return;
        }

        if (in_array($value, self::RESERVED, true)) {
            $fail('The :attribute ":input" is reserved.');
        }
    }
}

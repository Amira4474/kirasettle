<?php

namespace App\Exceptions;

use Illuminate\Http\JsonResponse;
use RuntimeException;

/**
 * A tenant action that is invalid in the tenant's current state,
 * e.g. deleting a shop that is still active. Rendered as HTTP 409 Conflict.
 */
class TenantActionNotAllowed extends RuntimeException
{
    /** Laravel calls render() automatically when this exception is not caught. */
    public function render(): JsonResponse
    {
        return response()->json([
            'message' => $this->getMessage(),
            'code' => 'tenant_action_not_allowed',
        ], 409);
    }
}

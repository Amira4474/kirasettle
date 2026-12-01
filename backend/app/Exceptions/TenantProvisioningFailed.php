<?php

namespace App\Exceptions;

use App\Models\Central\Tenant;
use Illuminate\Http\JsonResponse;
use RuntimeException;
use Throwable;

/** Thrown when creating or migrating a new tenant's database fails. */
class TenantProvisioningFailed extends RuntimeException
{
    public static function for(Tenant $tenant, Throwable $previous): self
    {
        return new self(
            "Provisioning tenant [{$tenant->id}] failed: {$previous->getMessage()}",
            previous: $previous,
        );
    }

    /**
     * HTTP response when provisioning fails during a console request. The
     * technical detail stays in tenants.provisioning_error and the logs
     * (Laravel reports the exception before rendering it).
     */
    public function render(): JsonResponse
    {
        return response()->json([
            'message' => 'The shop could not be set up. It was kept with status "failed"; see its details for the error.',
            'code' => 'provisioning_failed',
        ], 500);
    }
}

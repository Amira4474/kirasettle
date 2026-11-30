<?php

namespace App\Exceptions;

use App\Models\Central\Tenant;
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
}

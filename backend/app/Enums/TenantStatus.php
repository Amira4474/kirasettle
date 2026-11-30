<?php

namespace App\Enums;

/**
 * Lifecycle of a tenant (stored in tenants.status).
 *
 *   provisioning ──► active ◄──► suspended
 *        │
 *        └──────► failed   (database creation or migration threw; see provisioning_error)
 */
enum TenantStatus: string
{
    case Provisioning = 'provisioning';
    case Active = 'active';
    case Suspended = 'suspended';
    case Failed = 'failed';

    /** Only active tenants may use the tenant API. */
    public function canServeRequests(): bool
    {
        return $this === self::Active;
    }
}

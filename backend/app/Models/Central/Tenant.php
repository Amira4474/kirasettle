<?php

namespace App\Models\Central;

use App\Enums\TenantStatus;
use Stancl\Tenancy\Contracts\TenantWithDatabase;
use Stancl\Tenancy\Database\Concerns\HasDatabase;
use Stancl\Tenancy\Database\Concerns\HasDomains;
use Stancl\Tenancy\Database\Models\Tenant as BaseTenant;

/**
 * A business using KiraSettle. Stored in the CENTRAL database (`tenants` table).
 * Each tenant has its own database, named by TenancyServiceProvider (tenant_<id>).
 *
 * The base model always uses the central connection, even while tenancy is
 * initialised, so Tenant::find() works from inside a tenant request too.
 *
 * @property string $id Subdomain slug, e.g. "acme"
 * @property string $name Business display name
 * @property TenantStatus $status
 * @property string|null $provisioning_error
 */
class Tenant extends BaseTenant implements TenantWithDatabase
{
    use HasDatabase, HasDomains;

    /**
     * The primary key is the chosen subdomain slug, a string. stancl assumes an
     * auto-incrementing key when no ID generator is configured, and Eloquent
     * would then overwrite "acme" with MySQL's last insert id (0) after saving.
     */
    protected $keyType = 'string';

    public function getIncrementing(): bool
    {
        return false;
    }

    /**
     * Real columns on the tenants table. stancl stores any other attribute in the
     * `data` JSON column, including its internal ones such as tenancy_db_name.
     * The timestamps must be listed too, or they end up inside `data`.
     */
    public static function getCustomColumns(): array
    {
        return ['id', 'name', 'status', 'provisioning_error', 'created_at', 'updated_at'];
    }

    protected function casts(): array
    {
        return [
            'status' => TenantStatus::class,
        ];
    }
}

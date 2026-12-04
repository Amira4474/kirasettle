<?php

namespace App\Services\Platform;

use App\Contracts\TenantSchemaInstaller;
use App\Models\Central\Tenant;
use Stancl\Tenancy\Jobs\MigrateDatabase;

/** The real way: run database/migrations/tenant inside the tenant database. */
class MigrationSchemaInstaller implements TenantSchemaInstaller
{
    public function install(Tenant $tenant): void
    {
        dispatch_sync(new MigrateDatabase($tenant));
    }
}

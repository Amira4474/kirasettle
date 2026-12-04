<?php

namespace App\Contracts;

use App\Models\Central\Tenant;

/**
 * Creates the tables of a new tenant's (already created, empty) database.
 *
 * An interface, so the provisioning service doesn't care HOW: the app runs
 * the tenant migrations (MigrationSchemaInstaller), while the test suite
 * copies a pre-migrated template database, which is much faster.
 */
interface TenantSchemaInstaller
{
    public function install(Tenant $tenant): void;
}

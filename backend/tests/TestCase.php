<?php

namespace Tests;

use App\Contracts\TenantSchemaInstaller;
use App\Services\Platform\MigrationSchemaInstaller;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Tests\Support\TemplateSchemaInstaller;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // Fast tenant databases: copy a migrated template instead of migrating.
        $this->app->bind(TenantSchemaInstaller::class, TemplateSchemaInstaller::class);
    }

    /** For tests that must exercise the real tenant migrations (provisioning). */
    protected function useRealTenantMigrations(): void
    {
        $this->app->bind(TenantSchemaInstaller::class, MigrationSchemaInstaller::class);
    }
}

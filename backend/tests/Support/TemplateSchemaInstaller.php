<?php

namespace Tests\Support;

use App\Contracts\TenantSchemaInstaller;
use App\Models\Central\Tenant;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;

/**
 * TESTS ONLY: gives a new tenant database its tables by copying a template.
 *
 * Running ~10 tenant migrations costs about 3 seconds per tenant, and almost
 * every test creates one or two tenants. Instead, the template database is
 * migrated ONCE per test run, and each tenant gets a copy of its tables:
 *   - SHOW CREATE TABLE → exact structure, including indexes and foreign keys;
 *   - INSERT … SELECT    → the rows the migrations created (the `migrations`
 *                          table itself, and the default settings row).
 *
 * TenantProvisioningTest keeps using the real migrations, so they stay tested.
 */
final class TemplateSchemaInstaller implements TenantSchemaInstaller
{
    /** Deliberately NOT matching "tenant_test_%", which resetTenancy() drops after each test. */
    public const TEMPLATE_DATABASE = 'tenant_template_test';

    /** Static: survives between tests in the same PHP process (one test run). */
    private static bool $templateReady = false;

    public function install(Tenant $tenant): void
    {
        self::prepareTemplate();

        $target = $tenant->database()->getName();
        $connection = $this->connectionTo($target, 'tenant_install');
        $tables = $connection->select(
            "SELECT TABLE_NAME AS name FROM information_schema.tables WHERE table_schema = ? AND table_type = 'BASE TABLE'",
            [self::TEMPLATE_DATABASE],
        );

        // Tables are created in alphabetical order, so a table may reference
        // one that doesn't exist yet: check foreign keys only once all exist.
        $connection->statement('SET FOREIGN_KEY_CHECKS = 0');
        try {
            foreach ($tables as $table) {
                $create = $connection->selectOne('SHOW CREATE TABLE `'.self::TEMPLATE_DATABASE.'`.`'.$table->name.'`');
                // Unqualified names in the statement resolve to this connection's
                // database (the new tenant), foreign key references included.
                $connection->statement($create->{'Create Table'});
                $connection->statement('INSERT INTO `'.$table->name.'` SELECT * FROM `'.self::TEMPLATE_DATABASE.'`.`'.$table->name.'`');
            }
        } finally {
            $connection->statement('SET FOREIGN_KEY_CHECKS = 1');
            DB::disconnect('tenant_install');
        }
    }

    /** Migrate the template once per test run, so it always matches the current migrations. */
    private static function prepareTemplate(): void
    {
        if (self::$templateReady) {
            return;
        }

        $central = DB::connection('mysql');
        $central->statement('DROP DATABASE IF EXISTS `'.self::TEMPLATE_DATABASE.'`');
        $central->statement('CREATE DATABASE `'.self::TEMPLATE_DATABASE.'` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');

        (new self)->connectionTo(self::TEMPLATE_DATABASE, 'tenant_template');
        Artisan::call('migrate', [
            '--database' => 'tenant_template',
            '--path' => database_path('migrations/tenant'),
            '--realpath' => true,
            '--force' => true,
        ]);
        DB::disconnect('tenant_template');

        self::$templateReady = true;
    }

    /** A connection like the central one, but pointed at another database. */
    private function connectionTo(string $database, string $name): \Illuminate\Database\Connection
    {
        config(["database.connections.{$name}" => [...config('database.connections.mysql'), 'database' => $database]]);
        DB::purge($name);

        return DB::connection($name);
    }
}

<?php

namespace Tests\Support;

use Illuminate\Database\ConnectionInterface;
use Illuminate\Foundation\Testing\DatabaseTruncation;

/**
 * Laravel's DatabaseTruncation (migrate once, then empty the tables before
 * each test), but emptying with DELETE instead of TRUNCATE.
 *
 * TRUNCATE is DDL in MySQL (~50 ms per table here); DELETE on a handful of
 * rows takes ~2 ms. The central tables in tests only ever hold a few rows.
 * (RefreshDatabase can't be used at all: CREATE DATABASE commits implicitly.)
 */
trait RefreshesCentralDatabase
{
    use DatabaseTruncation;

    protected function truncateTablesForConnection(ConnectionInterface $connection, ?string $name): void
    {
        $connection->statement('SET FOREIGN_KEY_CHECKS = 0'); // delete order doesn't matter
        try {
            foreach ($this->getAllTablesForConnection($connection, $name) as $table) {
                if ($table['name'] !== 'migrations') {
                    $connection->table($table['name'])->delete();
                }
            }
        } finally {
            $connection->statement('SET FOREIGN_KEY_CHECKS = 1');
        }
    }
}

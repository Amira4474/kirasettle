<?php

use Illuminate\Support\Facades\DB;

it('reports ok when the database is reachable', function () {
    $this->getJson('/api/v1/health')
        ->assertOk()
        ->assertJson([
            'status' => 'ok',
            'app' => 'KiraSettle',
            'checks' => ['database' => 'ok'],
        ])
        ->assertJsonStructure(['status', 'app', 'environment', 'checks' => ['database'], 'timestamp']);
});

it('reports degraded with 503 when the database is unreachable', function () {
    // Point the connection at a database that does not exist, then drop the
    // cached connection so the next query reconnects with the bad config.
    config(['database.connections.mysql.database' => 'kirasettle_does_not_exist']);
    DB::purge('mysql');

    $this->getJson('/api/v1/health')
        ->assertStatus(503)
        ->assertJsonPath('status', 'degraded')
        ->assertJsonPath('checks.database', 'unreachable');
});

it('does not leak database error details to the client', function () {
    config(['database.connections.mysql.database' => 'kirasettle_does_not_exist']);
    DB::purge('mysql');

    $body = $this->getJson('/api/v1/health')->getContent();

    expect($body)->not->toContain('kirasettle_does_not_exist')
        ->and($body)->not->toContain('SQLSTATE');
});

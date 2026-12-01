<?php

namespace App\Services\Platform;

use App\Enums\TenantStatus;
use App\Exceptions\TenantActionNotAllowed;
use App\Models\Central\Tenant;

/**
 * Suspend, reactivate and delete tenants. Every change is audited.
 * Used by the platform console and by `php artisan tenants:set-status`.
 */
class TenantLifecycleService
{
    public function __construct(private readonly AuditLogger $audit) {}

    /** Blocks the shop: its API answers 403 tenant_suspended from the next request on. */
    public function suspend(Tenant $tenant): Tenant
    {
        $this->assertStatus($tenant, [TenantStatus::Active], 'Only active shops can be suspended.');

        $tenant->update(['status' => TenantStatus::Suspended]);
        $this->audit->record('tenant.suspended', $tenant);

        return $tenant;
    }

    public function activate(Tenant $tenant): Tenant
    {
        $this->assertStatus($tenant, [TenantStatus::Suspended], 'Only suspended shops can be reactivated.');

        $tenant->update(['status' => TenantStatus::Active]);
        $this->audit->record('tenant.activated', $tenant);

        return $tenant;
    }

    /**
     * Permanently deletes the shop: its database (all its data) and its central
     * records. Two-step safety: an active shop must be suspended first, and the
     * console additionally asks the admin to type the shop's id.
     */
    public function delete(Tenant $tenant): void
    {
        $this->assertStatus(
            $tenant,
            [TenantStatus::Suspended, TenantStatus::Failed],
            'Suspend the shop before deleting it.',
        );

        $database = $tenant->database();
        $databaseName = $database->getName();

        // Drop the database first: if that fails, the central records stay, so
        // the shop is still listed and the delete can be retried. A failed shop
        // may never have got a database, hence the existence check.
        if ($database->manager()->databaseExists($databaseName)) {
            $database->manager()->deleteDatabase($tenant);
        }

        $tenant->delete(); // domains and migration runs go with it (foreign keys cascade)

        $this->audit->record('tenant.deleted', $tenant->id, ['name' => $tenant->name, 'database' => $databaseName]);
    }

    /** @param  list<TenantStatus>  $allowed */
    private function assertStatus(Tenant $tenant, array $allowed, string $message): void
    {
        if (! in_array($tenant->status, $allowed, true)) {
            throw new TenantActionNotAllowed($message);
        }
    }
}

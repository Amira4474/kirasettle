<?php

namespace App\Services\Platform;

use App\Enums\TenantStatus;
use App\Exceptions\TenantProvisioningFailed;
use App\Models\Central\Tenant;
use App\Rules\TenantId;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Stancl\Tenancy\Database\Models\Domain;
use Stancl\Tenancy\Jobs\CreateDatabase;
use Stancl\Tenancy\Jobs\MigrateDatabase;
use Throwable;

/**
 * Creates a tenant end to end:
 *
 *   1. central records: tenants row (status "provisioning") + domains row
 *   2. CREATE DATABASE tenant_<id>
 *   3. run database/migrations/tenant inside it
 *   4. status "active", or "failed" with the error if steps 2–3 threw
 *
 * The steps run here, explicitly, instead of in stancl's TenantCreated event
 * pipeline, so the status is always recorded and a failure is never silent.
 *
 * Used by `php artisan tenants:create` now, and the platform console in Milestone 5.
 * Runs synchronously (a few seconds); a queued version is a post-MVP improvement.
 */
class TenantProvisioningService
{
    /**
     * @throws \Illuminate\Validation\ValidationException  invalid or duplicate id/name
     * @throws TenantProvisioningFailed  the database could not be created or migrated
     */
    public function provision(string $id, string $name): Tenant
    {
        // Validate here, at the lowest level, not only in the command or form:
        // the id ends up inside CREATE DATABASE (see App\Rules\TenantId).
        Validator::make(compact('id', 'name'), [
            'id' => ['required', new TenantId, Rule::unique(Tenant::class, 'id'), Rule::unique(Domain::class, 'domain')],
            'name' => ['required', 'string', 'max:255'],
        ])->validate();

        $tenant = Tenant::create([
            'id' => $id,
            'name' => $name,
            'status' => TenantStatus::Provisioning,
        ]);

        // Subdomain identification looks up just the first label ("acme"), not "acme.localhost".
        $tenant->domains()->create(['domain' => $id]);

        try {
            // CREATE DATABASE causes an implicit commit in MySQL, so these steps
            // cannot share one transaction. The status column records progress instead.
            dispatch_sync(new CreateDatabase($tenant));
            dispatch_sync(new MigrateDatabase($tenant));
        } catch (Throwable $e) {
            $tenant->refresh();
            $tenant->update([
                'status' => TenantStatus::Failed,
                'provisioning_error' => Str::limit($e->getMessage(), 2000),
            ]);

            throw TenantProvisioningFailed::for($tenant, $e);
        }

        // The jobs ran on a fresh copy of the tenant (SerializesModels reloads it) and
        // saved the generated database name into `data`. Reload before updating, or
        // this stale copy would overwrite `data` and lose that name.
        $tenant->refresh();

        $tenant->update([
            'status' => TenantStatus::Active,
            'provisioning_error' => null,
        ]);

        return $tenant;
    }
}

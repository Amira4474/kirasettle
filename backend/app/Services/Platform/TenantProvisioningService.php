<?php

namespace App\Services\Platform;

use App\Contracts\TenantSchemaInstaller;
use App\Enums\TenantStatus;
use App\Enums\UserRole;
use App\Exceptions\TenantProvisioningFailed;
use App\Models\Central\Tenant;
use App\Models\User;
use App\Rules\TenantId;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Stancl\Tenancy\Database\Models\Domain;
use Stancl\Tenancy\Jobs\CreateDatabase;
use Throwable;

/**
 * Creates a tenant end to end:
 *
 *   1. central records: tenants row (status "provisioning") + domains row
 *   2. CREATE DATABASE tenant_<id>
 *   3. create its tables (TenantSchemaInstaller: runs database/migrations/tenant)
 *   4. create the shop's first admin user inside it
 *   5. status "active", or "failed" with the error if steps 2–4 threw
 *
 * The steps run here, explicitly, instead of in stancl's TenantCreated event
 * pipeline, so the status is always recorded and a failure is never silent.
 *
 * Used by `php artisan tenants:create` and the platform console (POST /platform/tenants).
 * Runs synchronously (a few seconds); a queued version is a post-MVP improvement.
 */
class TenantProvisioningService
{
    /**
     * Constructor injection: Laravel's container builds this service and
     * passes in whatever TenantSchemaInstaller is bound (see AppServiceProvider).
     */
    public function __construct(
        private readonly AuditLogger $audit,
        private readonly TenantSchemaInstaller $schema,
    ) {}

    /**
     * Validation rules for a new tenant, keyed like the console's form fields.
     * Shared with App\Http\Requests\Platform\StoreTenantRequest: one source of truth.
     *
     * @return array<string, array<int, mixed>>
     */
    public static function rules(): array
    {
        return [
            'id' => ['required', 'string', new TenantId, Rule::unique(Tenant::class, 'id'), Rule::unique(Domain::class, 'domain')],
            'name' => ['required', 'string', 'max:255'],
            'admin_name' => ['required', 'string', 'max:255'],
            'admin_email' => ['required', 'email', 'max:255'],
        ];
    }

    /**
     * @throws \Illuminate\Validation\ValidationException  invalid or duplicate id/name
     * @throws TenantProvisioningFailed  the database could not be created or migrated
     */
    public function provision(string $id, string $name, string $adminName, string $adminEmail, string $adminPassword): Tenant
    {
        // Validate here, at the lowest level, not only in the command or form:
        // the id ends up inside CREATE DATABASE (see App\Rules\TenantId).
        Validator::make([
            'id' => $id,
            'name' => $name,
            'admin_name' => $adminName,
            'admin_email' => $adminEmail,
            'admin_password' => $adminPassword,
        ], [...self::rules(), 'admin_password' => ['required', 'string', 'min:12']])->validate();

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
            $this->schema->install($tenant);

            // The jobs ran on a fresh copy of the tenant (SerializesModels reloads it)
            // and saved the generated database name into `data`. Reload, or this
            // stale copy would overwrite `data` and lose that name on the next save.
            $tenant->refresh();

            // run() switches to the tenant database for the callback, then back.
            $tenant->run(fn () => User::create([
                'name' => $adminName,
                'email' => $adminEmail,
                'password' => $adminPassword, // hashed by the model's "hashed" cast
                'role' => UserRole::Admin,
            ]));
        } catch (Throwable $e) {
            $tenant->refresh(); // see above
            $tenant->update([
                'status' => TenantStatus::Failed,
                'provisioning_error' => Str::limit($e->getMessage(), 2000),
            ]);

            $this->audit->record('tenant.provisioning_failed', $tenant, ['error' => $tenant->provisioning_error]);

            throw TenantProvisioningFailed::for($tenant, $e);
        }

        $tenant->update([
            'status' => TenantStatus::Active,
            'provisioning_error' => null,
        ]);

        $this->audit->record('tenant.created', $tenant, ['name' => $tenant->name, 'admin_email' => $adminEmail]);

        return $tenant;
    }
}

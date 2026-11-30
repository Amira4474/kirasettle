<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateTenantsTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up(): void
    {
        Schema::create('tenants', function (Blueprint $table) {
            // The tenant's subdomain slug, e.g. "acme" for acme.localhost.
            // Max 50 so "tenant_" + id fits MySQL's 64-character database name limit.
            $table->string('id', 50)->primary();

            $table->string('name');
            // App\Enums\TenantStatus: provisioning | active | suspended | failed.
            // A string (not a MySQL ENUM) so adding a status needs no ALTER TABLE.
            $table->string('status', 20)->index();
            // Why provisioning failed, for the platform console (Milestone 5).
            $table->text('provisioning_error')->nullable();

            $table->timestamps();
            $table->json('data')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down(): void
    {
        Schema::dropIfExists('tenants');
    }
}

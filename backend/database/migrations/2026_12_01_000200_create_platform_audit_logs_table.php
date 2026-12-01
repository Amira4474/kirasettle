<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
| CENTRAL migration (Milestone 5): who did what on the platform, and to which tenant.
|
| tenant_id has no foreign key on purpose: the record of "tenant X was deleted"
| must outlive tenant X. platform_admin_id is null for actions run from artisan.
*/
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('platform_audit_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('platform_admin_id')->nullable()->constrained()->nullOnDelete();
            $table->string('action', 50);          // e.g. tenant.created, tenant.suspended
            $table->string('tenant_id', 50)->nullable()->index();
            $table->json('meta')->nullable();      // action details, e.g. the deleted shop's name
            $table->timestamp('created_at')->useCurrent()->index();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('platform_audit_logs');
    }
};

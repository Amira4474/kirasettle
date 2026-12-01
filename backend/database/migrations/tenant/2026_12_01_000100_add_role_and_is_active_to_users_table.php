<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
| TENANT migration (Milestone 4): staff roles and deactivation.
|
| A new migration instead of editing the original users migration, because
| existing tenant databases already ran that one. Apply to every tenant with:
|   php artisan tenants:migrate
*/
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // App\Enums\UserRole: admin | cashier. Existing users become cashiers
            // (least privilege); promote them explicitly.
            $table->string('role', 20)->default('cashier')->after('password')->index();
            // Deactivated staff cannot log in; their history (sales) stays intact.
            $table->boolean('is_active')->default(true)->after('role');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['role']);
            $table->dropColumn(['role', 'is_active']);
        });
    }
};

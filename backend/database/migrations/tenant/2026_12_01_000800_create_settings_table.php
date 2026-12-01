<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/*
| TENANT migration (Milestone 10): the shop's settings, as ONE typed row.
| (The plan sketched a key/value table; a single row gives real column types
| and defaults, and the set of settings is fixed.)
| The shop's display name stays on the central tenants table.
*/
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('settings', function (Blueprint $table) {
            $table->id();
            $table->char('currency', 3)->default('MYR');                    // ISO 4217
            $table->string('timezone', 64)->default('Asia/Kuala_Lumpur'); // IANA name
            $table->string('receipt_header', 255)->nullable();
            $table->string('receipt_footer', 500)->nullable();
            $table->timestamps();
        });

        // Every shop starts with the defaults, including shops created before this migration.
        DB::table('settings')->insert(['id' => 1, 'created_at' => now(), 'updated_at' => now()]);
    }

    public function down(): void
    {
        Schema::dropIfExists('settings');
    }
};

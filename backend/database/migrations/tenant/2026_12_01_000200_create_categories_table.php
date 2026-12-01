<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
| TENANT migration (Milestone 6): product categories, e.g. "Beverages".
| Apply to existing shops with: php artisan tenants:migrate
*/
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('categories', function (Blueprint $table) {
            $table->id();
            // Unique per shop (each shop has its own database). The utf8mb4_unicode_ci
            // collation makes the check case-insensitive: "Drinks" and "drinks" clash.
            $table->string('name', 100)->unique();
            // URL-friendly version of the name ("Hot Drinks" → "hot-drinks").
            $table->string('slug', 120)->unique();
            $table->string('description', 500)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('categories');
    }
};

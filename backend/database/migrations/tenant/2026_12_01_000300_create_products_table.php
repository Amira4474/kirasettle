<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
| TENANT migration (Milestone 7): the shop's product catalogue.
| Apply to existing shops with: php artisan tenants:migrate
*/
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            // restrictOnDelete: MySQL refuses to delete a category that still has
            // products (the API checks first and answers 409 with a clear message).
            $table->foreignId('category_id')->constrained()->restrictOnDelete();
            $table->string('sku', 64)->unique();          // shop's own code, e.g. "BEV-COLA-330"
            $table->string('barcode', 64)->nullable()->unique(); // EAN/UPC printed on the item
            $table->string('name', 150)->index();
            $table->string('description', 1000)->nullable();
            // Money: exact decimals, never FLOAT/DOUBLE (binary floats can't hold 0.10 exactly).
            $table->decimal('price', 12, 2);              // selling price
            $table->decimal('cost', 12, 2)->nullable();   // purchase cost, admin-only
            // Changed only through stock movements (Milestone 8), never by editing the product.
            $table->unsignedInteger('stock_quantity')->default(0);
            $table->unsignedInteger('reorder_level')->default(0); // "low stock" at or below this
            $table->boolean('is_active')->default(true)->index();  // inactive = hidden from the POS
            $table->timestamps();
            // Archived instead of deleted: past sales must keep pointing at the product.
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('products');
    }
};

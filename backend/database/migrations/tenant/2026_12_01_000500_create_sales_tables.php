<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
| TENANT migration (Milestone 9): sales, their line items, and the per-day
| receipt number counter. Apply to existing shops with: php artisan tenants:migrate
*/
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sales', function (Blueprint $table) {
            $table->id();
            $table->string('receipt_no', 30)->unique();           // KS-20261201-0001
            $table->foreignId('user_id')->constrained()->restrictOnDelete(); // cashier
            $table->decimal('subtotal', 12, 2);
            $table->decimal('discount_total', 12, 2)->default(0);
            $table->decimal('total', 12, 2);
            $table->decimal('amount_tendered', 12, 2);
            $table->decimal('change_due', 12, 2)->default(0);
            $table->string('payment_method', 20);                  // App\Enums\PaymentMethod
            $table->string('status', 20)->default('completed')->index(); // App\Enums\SaleStatus
            // Sent by the POS with every checkout; a retry with the same key
            // returns the existing sale instead of charging twice.
            $table->string('idempotency_key', 100)->unique();
            $table->timestamps();
            $table->index('created_at');
            $table->index(['user_id', 'created_at']);
        });

        Schema::create('sale_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sale_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->constrained()->restrictOnDelete();
            // Snapshots: the receipt must show what was sold at that moment, even
            // if the product is later renamed, repriced or archived.
            $table->string('product_name', 150);
            $table->string('sku', 64);
            $table->decimal('unit_price', 12, 2);
            $table->unsignedInteger('quantity');
            $table->decimal('line_total', 12, 2);
            $table->index('sale_id');
        });

        // One row per day; incremented atomically to number receipts.
        Schema::create('receipt_sequences', function (Blueprint $table) {
            $table->date('date')->primary();
            $table->unsignedInteger('last_number');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('receipt_sequences');
        Schema::dropIfExists('sale_items');
        Schema::dropIfExists('sales');
    }
};

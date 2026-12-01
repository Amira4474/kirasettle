<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
| TENANT migration (Milestone 8): the stock ledger.
|
| Every change to products.stock_quantity writes one row here, inside the same
| transaction. Rows are never updated or deleted, so the history of any
| product's stock can always be reconstructed and explained.
*/
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stock_movements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained()->restrictOnDelete();
            $table->foreignId('user_id')->constrained()->restrictOnDelete(); // who did it
            $table->string('type', 20);              // App\Enums\StockMovementType
            $table->integer('quantity');             // signed: +10 received, -2 damaged
            $table->unsignedInteger('balance_after'); // stock right after this movement
            $table->string('reason', 255)->nullable();
            // What caused it, e.g. a sale (Milestone 9): reference_type + reference_id.
            $table->nullableMorphs('reference');
            $table->timestamp('created_at')->useCurrent();
            $table->index(['product_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stock_movements');
    }
};

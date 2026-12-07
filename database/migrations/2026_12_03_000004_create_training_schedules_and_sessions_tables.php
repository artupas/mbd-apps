<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('training_schedules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('age_group_id')->constrained('age_groups')->cascadeOnDelete();
            $table->unsignedTinyInteger('day_of_week'); // 1 (Senin) - 7 (Minggu)
            $table->string('start_time', 10); // HH:MM
            $table->string('end_time', 10)->nullable(); // HH:MM
            $table->string('location');
            $table->string('admin_contact_name');
            $table->string('admin_contact_phone', 30);
            $table->boolean('is_active')->default(true);
            $table->date('effective_from')->nullable();
            $table->timestamps();
        });

        Schema::create('training_sessions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('age_group_id')->constrained('age_groups')->cascadeOnDelete();
            $table->foreignId('training_schedule_id')->nullable()->constrained('training_schedules')->nullOnDelete();
            $table->date('session_date');
            $table->string('start_time', 10);
            $table->string('end_time', 10)->nullable();
            $table->string('location');
            $table->string('status', 20)->default('scheduled'); // scheduled | holiday | relocated
            $table->string('override_location')->nullable();
            $table->string('notes')->nullable();
            $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['age_group_id', 'session_date'], 'idx_session_ku_date');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('training_sessions');
        Schema::dropIfExists('training_schedules');
    }
};

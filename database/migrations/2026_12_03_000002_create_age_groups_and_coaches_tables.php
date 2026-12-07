<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('age_groups', function (Blueprint $table) {
            $table->id();
            $table->string('name', 50)->unique();
            $table->unsignedTinyInteger('min_age');
            $table->unsignedTinyInteger('max_age');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('coaches', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->unique()->constrained('users')->nullOnDelete();
            $table->string('name');
            $table->string('phone', 30)->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('age_group_coach', function (Blueprint $table) {
            $table->id();
            $table->foreignId('age_group_id')->constrained('age_groups')->cascadeOnDelete();
            $table->foreignId('coach_id')->constrained('coaches')->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['age_group_id', 'coach_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('age_group_coach');
        Schema::dropIfExists('coaches');
        Schema::dropIfExists('age_groups');
    }
};

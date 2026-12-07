<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('students', function (Blueprint $table) {
            $table->id();
            $table->string('full_name');
            $table->string('nickname', 100);
            $table->string('birth_place', 120);
            $table->date('birth_date');
            $table->text('address');
            $table->string('school_origin');
            $table->string('parent_name');
            $table->string('parent_phone', 30);
            $table->date('registered_at');
            $table->timestamps();
        });

        Schema::create('student_age_group_histories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained('students')->cascadeOnDelete();
            $table->foreignId('age_group_id')->constrained('age_groups')->restrictOnDelete();
            $table->date('start_date');
            $table->date('end_date')->nullable();
            $table->string('notes')->nullable();
            $table->timestamps();

            $table->index(['student_id', 'start_date', 'end_date'], 'idx_student_membership_dates');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('student_age_group_histories');
        Schema::dropIfExists('students');
    }
};

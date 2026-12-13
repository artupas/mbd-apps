<?php

namespace Database\Seeders;

use App\Models\Student;
use App\Models\TrainingSession;
use App\Models\User;
use App\Services\TrainingSessionService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class AttendanceSeeder extends Seeder
{
    public function run(TrainingSessionService $service): void
    {
        $start = today()->startOfMonth();
        $end = today()->subDay();
        if ($end->lt($start)) {
            return;
        }

        $admin = User::where('email', 'admin@mbd.my.id')->firstOrFail();
        $sampleIds = AgeGroupStudentSeeder::sampleStudents()->pluck('id');
        $service->ensureSessionsForRange($start, $end);
        $sessions = TrainingSession::with('ageGroup.coaches')
            ->whereBetween('session_date', [$start->toDateString(), $end->toDateString()])
            ->whereHas('schedule', fn ($query) => $query->where('is_active', true)->where('location', 'like', 'GOR Basket MBD Lapangan %'))
            ->where('status', 'scheduled')->doesntHave('attendance')->get();

        foreach ($sessions as $session) {
            $date = $session->session_date;
            $students = Student::whereHas('membershipHistories', function ($query) use ($session, $date): void {
                $query->where('age_group_id', $session->age_group_id)
                    ->whereDate('start_date', '<=', $date)
                    ->where(fn ($range) => $range->whereNull('end_date')->orWhereDate('end_date', '>=', $date));
            })->get();
            $coaches = $session->ageGroup->coaches->where('is_active', true)->sortBy('id')->values();
            if ($coaches->isEmpty() || $students->isEmpty() || $students->pluck('id')->diff($sampleIds)->isNotEmpty()) {
                continue;
            }

            DB::transaction(function () use ($session, $students, $coaches, $date, $admin): void {
                $offset = ($date->weekOfMonth - 1) * 2;
                $attendance = $session->attendance()->create([
                    'coach_id' => $coaches[$offset % $coaches->count()]->id,
                    'recorded_by' => $admin->id,
                    'recorded_at' => $date->copy()->setTimeFromTimeString($session->end_time ?? $session->start_time),
                ]);
                $assistantCount = min($coaches->count() - 1, $coaches->count() > 4 ? 2 : $date->weekOfMonth % 2 + 1);
                for ($i = 1; $i <= $assistantCount; $i++) {
                    $attendance->assistants()->attach($coaches[($offset + $i) % $coaches->count()]->id);
                }

                foreach ($students as $student) {
                    $attendance->entries()->create([
                        'student_id' => $student->id,
                        'student_name_snapshot' => $student->full_name,
                        'student_nickname_snapshot' => $student->nickname,
                        'status' => ($student->id + $date->day) % 6 === 0 ? 'absent' : 'present',
                    ]);
                }
            });
        }
    }
}

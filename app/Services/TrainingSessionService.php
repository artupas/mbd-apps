<?php

namespace App\Services;

use App\Models\TrainingSchedule;
use App\Models\TrainingSession;
use Carbon\Carbon;
use Carbon\CarbonPeriod;

class TrainingSessionService
{
    public function ensureSessionsForRange(Carbon $from, Carbon $to, ?int $ageGroupId = null): void
    {
        $schedules = TrainingSchedule::query()
            ->where('is_active', true)
            ->when($ageGroupId, fn ($q) => $q->where('age_group_id', $ageGroupId))
            ->get();

        if ($schedules->isEmpty()) {
            return;
        }

        $period = CarbonPeriod::create($from->copy()->startOfDay(), $to->copy()->startOfDay());

        foreach ($period as $date) {
            $isoDay = $date->dayOfWeekIso;
            $dateStr = $date->toDateString();

            foreach ($schedules as $schedule) {
                if ($schedule->day_of_week !== $isoDay) {
                    continue;
                }

                if ($schedule->effective_from && $dateStr < $schedule->effective_from->toDateString()) {
                    continue;
                }

                TrainingSession::firstOrCreate(
                    [
                        'training_schedule_id' => $schedule->id,
                        'session_date' => $dateStr,
                    ],
                    [
                        'age_group_id' => $schedule->age_group_id,
                        'start_time' => $schedule->start_time,
                        'end_time' => $schedule->end_time,
                        'location' => $schedule->location,
                        'status' => 'scheduled',
                    ]
                );
            }
        }
    }
}

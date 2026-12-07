<?php

namespace App\Http\Controllers;

use App\Models\AgeGroup;
use App\Models\TrainingSchedule;
use App\Models\TrainingSession;
use App\Services\TrainingSessionService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PublicScheduleController extends Controller
{
    private const DAY_NAMES = [
        1 => 'Senin',
        2 => 'Selasa',
        3 => 'Rabu',
        4 => 'Kamis',
        5 => 'Jumat',
        6 => 'Sabtu',
        7 => 'Minggu',
    ];

    public function index(Request $request, TrainingSessionService $sessionService): Response
    {
        $ageGroups = AgeGroup::query()
            ->where('is_active', true)
            ->orderBy('min_age')
            ->get(['id', 'name', 'min_age', 'max_age']);

        $selectedKuId = $request->integer('ku') ?: ($ageGroups->first()?->id);

        if ($selectedKuId && ! $ageGroups->contains('id', $selectedKuId)) {
            $selectedKuId = $ageGroups->first()?->id;
        }

        $today = Carbon::today();
        $endDate = $today->copy()->addDays(14);

        if ($selectedKuId) {
            $sessionService->ensureSessionsForRange($today, $endDate, $selectedKuId);
        }

        $routineSchedules = $selectedKuId
            ? TrainingSchedule::query()
                ->where('age_group_id', $selectedKuId)
                ->where('is_active', true)
                ->orderBy('day_of_week')
                ->orderBy('start_time')
                ->get()
                ->map(fn (TrainingSchedule $schedule) => [
                    'id' => $schedule->id,
                    'day_name' => self::DAY_NAMES[$schedule->day_of_week] ?? '-',
                    'start_time' => $schedule->start_time,
                    'end_time' => $schedule->end_time,
                    'location' => $schedule->location,
                    'admin_contact_name' => $schedule->admin_contact_name,
                    'admin_contact_phone' => $schedule->admin_contact_phone,
                ])
            : collect();

        $sessions = $selectedKuId
            ? TrainingSession::query()
                ->where('age_group_id', $selectedKuId)
                ->whereBetween('session_date', [$today->toDateString(), $endDate->toDateString()])
                ->orderBy('session_date')
                ->orderBy('start_time')
                ->get()
                ->map(fn (TrainingSession $session) => [
                    'id' => $session->id,
                    'session_date' => $session->session_date->toDateString(),
                    'day_name' => self::DAY_NAMES[$session->session_date->dayOfWeekIso] ?? '-',
                    'start_time' => $session->start_time,
                    'end_time' => $session->end_time,
                    'location' => $session->effectiveLocation(),
                    'regular_location' => $session->location,
                    'status' => $session->status,
                    'notes' => $session->notes,
                ])
            : collect();

        $contact = $routineSchedules->first()
            ? [
                'name' => $routineSchedules->first()['admin_contact_name'],
                'phone' => $routineSchedules->first()['admin_contact_phone'],
            ]
            : null;

        return Inertia::render('Public/Schedule', [
            'ageGroups' => $ageGroups,
            'selectedKuId' => $selectedKuId,
            'routineSchedules' => $routineSchedules,
            'sessions' => $sessions,
            'adminContact' => $contact,
        ]);
    }
}

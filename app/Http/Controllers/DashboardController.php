<?php

namespace App\Http\Controllers;

use App\Models\AgeGroup;
use App\Models\Coach;
use App\Models\StudentAgeGroupHistory;
use App\Models\TrainingSession;
use App\Services\TrainingSessionService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request, TrainingSessionService $sessionService): Response
    {
        $user = $request->user();
        $allowedKuIds = $user->allowedAgeGroupIds();

        $today = Carbon::today();
        $sessionService->ensureSessionsForRange($today, $today->copy()->addDays(7));

        $upcomingSessions = TrainingSession::query()
            ->with(['ageGroup', 'attendance'])
            ->whereBetween('session_date', [$today->toDateString(), $today->copy()->addDays(7)->toDateString()])
            ->when($allowedKuIds !== null, fn ($q) => $q->whereIn('age_group_id', $allowedKuIds))
            ->orderBy('session_date')
            ->orderBy('start_time')
            ->limit(8)
            ->get()
            ->map(fn (TrainingSession $session) => [
                'id' => $session->id,
                'age_group_id' => $session->age_group_id,
                'age_group_name' => $session->ageGroup->name,
                'session_date' => $session->session_date->toDateString(),
                'start_time' => $session->start_time,
                'end_time' => $session->end_time,
                'location' => $session->effectiveLocation(),
                'status' => $session->status,
                'has_attendance' => $session->attendance !== null,
            ]);

        $activeStudentsCount = StudentAgeGroupHistory::query()
            ->whereNull('end_date')
            ->when($allowedKuIds !== null, fn ($q) => $q->whereIn('age_group_id', $allowedKuIds))
            ->distinct('student_id')
            ->count('student_id');

        $activeKusCount = AgeGroup::query()
            ->where('is_active', true)
            ->when($allowedKuIds !== null, fn ($q) => $q->whereIn('id', $allowedKuIds))
            ->count();

        $activeCoachesCount = $user->isAdmin()
            ? Coach::query()->where('is_active', true)->count()
            : null;

        return Inertia::render('Dashboard', [
            'summary' => [
                'active_students' => $activeStudentsCount,
                'active_kus' => $activeKusCount,
                'active_coaches' => $activeCoachesCount,
            ],
            'upcomingSessions' => $upcomingSessions,
            'publicScheduleUrl' => route('public.schedule'),
        ]);
    }
}

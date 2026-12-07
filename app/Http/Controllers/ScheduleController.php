<?php

namespace App\Http\Controllers;

use App\Models\AgeGroup;
use App\Models\TrainingSchedule;
use App\Models\TrainingSession;
use App\Services\TrainingSessionService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ScheduleController extends Controller
{
    public function index(Request $request, TrainingSessionService $sessionService): Response
    {
        $user = $request->user();
        $allowedKuIds = $user->allowedAgeGroupIds();

        $ageGroups = AgeGroup::query()
            ->where('is_active', true)
            ->when($allowedKuIds !== null, fn ($q) => $q->whereIn('id', $allowedKuIds))
            ->orderBy('min_age')
            ->get(['id', 'name']);

        $selectedKuId = $request->integer('age_group_id') ?: null;
        if ($selectedKuId !== null && $allowedKuIds !== null && ! in_array($selectedKuId, $allowedKuIds, true)) {
            abort(403, 'Anda tidak memiliki akses ke kelompok umur ini.');
        }

        $from = Carbon::today();
        $to = Carbon::today()->addDays(21);
        $sessionService->ensureSessionsForRange($from, $to, $selectedKuId);

        $routineSchedules = TrainingSchedule::query()
            ->with('ageGroup:id,name')
            ->when($allowedKuIds !== null, fn ($q) => $q->whereIn('age_group_id', $allowedKuIds))
            ->when($selectedKuId !== null, fn ($q) => $q->where('age_group_id', $selectedKuId))
            ->orderBy('age_group_id')
            ->orderBy('day_of_week')
            ->orderBy('start_time')
            ->get()
            ->map(fn (TrainingSchedule $schedule) => [
                'id' => $schedule->id,
                'age_group_id' => $schedule->age_group_id,
                'age_group_name' => $schedule->ageGroup->name,
                'day_of_week' => $schedule->day_of_week,
                'start_time' => $schedule->start_time,
                'end_time' => $schedule->end_time,
                'location' => $schedule->location,
                'admin_contact_name' => $schedule->admin_contact_name,
                'admin_contact_phone' => $schedule->admin_contact_phone,
                'is_active' => $schedule->is_active,
                'effective_from' => $schedule->effective_from?->toDateString(),
            ]);

        $sessions = TrainingSession::query()
            ->with(['ageGroup:id,name', 'attendance:id,training_session_id'])
            ->whereBetween('session_date', [$from->toDateString(), $to->toDateString()])
            ->when($allowedKuIds !== null, fn ($q) => $q->whereIn('age_group_id', $allowedKuIds))
            ->when($selectedKuId !== null, fn ($q) => $q->where('age_group_id', $selectedKuId))
            ->orderBy('session_date')
            ->orderBy('start_time')
            ->get()
            ->map(fn (TrainingSession $session) => [
                'id' => $session->id,
                'age_group_id' => $session->age_group_id,
                'age_group_name' => $session->ageGroup->name,
                'session_date' => $session->session_date->toDateString(),
                'start_time' => $session->start_time,
                'end_time' => $session->end_time,
                'location' => $session->location,
                'effective_location' => $session->effectiveLocation(),
                'status' => $session->status,
                'override_location' => $session->override_location,
                'notes' => $session->notes,
                'has_attendance' => $session->attendance !== null,
            ]);

        return Inertia::render('Schedules/Index', [
            'ageGroups' => $ageGroups,
            'selectedKuId' => $selectedKuId,
            'routineSchedules' => $routineSchedules,
            'sessions' => $sessions,
            'publicScheduleUrl' => route('public.schedule'),
        ]);
    }

    public function storeSchedule(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'age_group_id' => ['required', 'integer', Rule::exists('age_groups', 'id')->where('is_active', true)],
            'day_of_week' => ['required', 'integer', 'between:1,7'],
            'start_time' => ['required', 'string', 'max:10'],
            'end_time' => ['nullable', 'string', 'max:10'],
            'location' => ['required', 'string', 'max:255'],
            'admin_contact_name' => ['required', 'string', 'max:255'],
            'admin_contact_phone' => ['required', 'string', 'max:30'],
            'effective_from' => ['nullable', 'date'],
        ]);

        TrainingSchedule::create([
            ...$validated,
            'is_active' => true,
            'effective_from' => $validated['effective_from'] ?? now()->toDateString(),
        ]);

        return back()->with('success', 'Jadwal rutin berhasil ditambahkan.');
    }

    public function updateSchedule(Request $request, TrainingSchedule $schedule): RedirectResponse
    {
        $validated = $request->validate([
            'day_of_week' => ['required', 'integer', 'between:1,7'],
            'start_time' => ['required', 'string', 'max:10'],
            'end_time' => ['nullable', 'string', 'max:10'],
            'location' => ['required', 'string', 'max:255'],
            'admin_contact_name' => ['required', 'string', 'max:255'],
            'admin_contact_phone' => ['required', 'string', 'max:30'],
            'is_active' => ['boolean'],
        ]);

        $schedule->update($validated);

        // Apply routine update only to upcoming scheduled sessions without attendance
        TrainingSession::query()
            ->where('training_schedule_id', $schedule->id)
            ->where('session_date', '>=', Carbon::today()->toDateString())
            ->where('status', 'scheduled')
            ->whereDoesntHave('attendance')
            ->update([
                'start_time' => $validated['start_time'],
                'end_time' => $validated['end_time'] ?? null,
                'location' => $validated['location'],
            ]);

        return back()->with('success', 'Jadwal rutin diperbarui untuk sesi mendatang.');
    }

    public function storeSession(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'age_group_id' => ['required', 'integer', Rule::exists('age_groups', 'id')->where('is_active', true)],
            'session_date' => ['required', 'date'],
            'start_time' => ['required', 'string', 'max:10'],
            'end_time' => ['nullable', 'string', 'max:10'],
            'location' => ['required', 'string', 'max:255'],
            'notes' => ['nullable', 'string', 'max:255'],
        ]);

        TrainingSession::create([
            ...$validated,
            'training_schedule_id' => null,
            'status' => 'scheduled',
            'updated_by' => $request->user()->id,
        ]);

        return back()->with('success', 'Sesi latihan tambahan berhasil dibuat.');
    }

    public function updateSession(Request $request, TrainingSession $session): RedirectResponse
    {
        $user = $request->user();
        if (! $user->canAccessAgeGroup($session->age_group_id)) {
            abort(403, 'Anda tidak ditugaskan pada kelompok umur untuk sesi ini.');
        }

        $validated = $request->validate([
            'status' => ['required', Rule::in(['scheduled', 'holiday', 'relocated'])],
            'override_location' => ['required_if:status,relocated', 'nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string', 'max:255'],
        ], [
            'override_location.required_if' => 'Lokasi pengganti wajib diisi saat memilih Pindah Tempat.',
        ]);

        $session->update([
            'status' => $validated['status'],
            'override_location' => $validated['status'] === 'relocated' ? $validated['override_location'] : null,
            'notes' => $validated['notes'] ?? null,
            'updated_by' => $user->id,
        ]);

        return back()->with('success', 'Status sesi latihan berhasil diperbarui.');
    }
}

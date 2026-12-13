<?php

namespace App\Http\Controllers;

use App\Models\AgeGroup;
use App\Models\Attendance;
use App\Models\AttendanceEntry;
use App\Models\Coach;
use App\Models\Student;
use App\Models\TrainingSession;
use App\Services\TrainingSessionService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class AttendanceController extends Controller
{
    public function index(Request $request, TrainingSessionService $sessionService): Response
    {
        $user = $request->user();
        $allowedKuIds = $user->allowedAgeGroupIds();

        $date = $request->string('date')->toString() ?: Carbon::today()->toDateString();
        $parsedDate = Carbon::parse($date);

        $ageGroups = AgeGroup::query()
            ->where('is_active', true)
            ->when($allowedKuIds !== null, fn ($q) => $q->whereIn('id', $allowedKuIds))
            ->orderBy('min_age')
            ->get(['id', 'name']);

        $selectedKuId = $request->integer('age_group_id') ?: ($ageGroups->first()?->id);

        if ($selectedKuId !== null && $allowedKuIds !== null && ! in_array($selectedKuId, $allowedKuIds, true)) {
            abort(403, 'Anda tidak memiliki akses ke kelompok umur ini.');
        }

        if ($selectedKuId) {
            $sessionService->ensureSessionsForRange($parsedDate, $parsedDate, $selectedKuId);
        }

        $sessions = $selectedKuId
            ? TrainingSession::query()
                ->with('attendance')
                ->where('age_group_id', $selectedKuId)
                ->whereDate('session_date', $parsedDate->toDateString())
                ->orderBy('start_time')
                ->orderBy('id')
                ->get()
            : collect();

        $selectedSessionId = $request->integer('session_id') ?: ($sessions->first()?->id);
        $selectedSession = $sessions->firstWhere('id', $selectedSessionId) ?? $sessions->first();

        $coaches = [];
        $assistants = [];
        $participants = [];
        $existingAttendance = null;

        if ($selectedSession) {
            $selectedSession->load(['attendance.entries', 'attendance.coach', 'attendance.assistants']);

            $coaches = Coach::query()
                ->where('is_active', true)
                ->whereHas('ageGroups', fn ($q) => $q->where('age_groups.id', $selectedSession->age_group_id))
                ->orderBy('name')->get(['id', 'name']);

            $assistants = Coach::where('is_active', true)->orderBy('name')->get(['id', 'name']);

            if ($selectedSession->attendance) {
                $existingAttendance = [
                    'id' => $selectedSession->attendance->id,
                    'coach_id' => $selectedSession->attendance->coach_id,
                    'assistant_ids' => $selectedSession->attendance->assistants->modelKeys(),
                    'coach_name' => $selectedSession->attendance->coach?->name,
                    'recorded_at' => $selectedSession->attendance->recorded_at->toDateTimeString(),
                ];

                $participants = $selectedSession->attendance->entries
                    ->map(fn (AttendanceEntry $entry) => [
                        'student_id' => $entry->student_id,
                        'full_name' => $entry->student_name_snapshot,
                        'nickname' => $entry->student_nickname_snapshot,
                        'present' => $entry->status === 'present',
                    ])
                    ->values();
            } else {
                $sessionDateStr = $selectedSession->session_date->toDateString();
                $participants = Student::query()
                    ->whereHas('membershipHistories', function ($q) use ($selectedSession, $sessionDateStr) {
                        $q->where('age_group_id', $selectedSession->age_group_id)
                            ->where('start_date', '<=', $sessionDateStr)
                            ->where(function ($sub) use ($sessionDateStr) {
                                $sub->whereNull('end_date')
                                    ->orWhere('end_date', '>=', $sessionDateStr);
                            });
                    })
                    ->orderBy('full_name')
                    ->get()
                    ->map(fn (Student $student) => [
                        'student_id' => $student->id,
                        'full_name' => $student->full_name,
                        'nickname' => $student->nickname,
                        'present' => false,
                    ])
                    ->values();
            }
        }

        return Inertia::render('Attendance/Index', [
            'filters' => [
                'date' => $parsedDate->toDateString(),
                'age_group_id' => $selectedKuId,
                'session_id' => $selectedSession?->id,
            ],
            'ageGroups' => $ageGroups,
            'sessions' => $sessions->map(fn (TrainingSession $s) => [
                'id' => $s->id,
                'start_time' => $s->start_time,
                'end_time' => $s->end_time,
                'location' => $s->effectiveLocation(),
                'status' => $s->status,
                'attendance_status' => $s->status === 'holiday'
                    ? 'Libur'
                    : ($s->attendance ? 'Sudah diisi' : 'Belum diisi'),
            ])->values(),
            'selectedSession' => $selectedSession ? [
                'id' => $selectedSession->id,
                'age_group_id' => $selectedSession->age_group_id,
                'session_date' => $selectedSession->session_date->toDateString(),
                'start_time' => $selectedSession->start_time,
                'end_time' => $selectedSession->end_time,
                'location' => $selectedSession->effectiveLocation(),
                'status' => $selectedSession->status,
                'notes' => $selectedSession->notes,
            ] : null,
            'coaches' => $coaches,
            'assistants' => $assistants,
            'existingAttendance' => $existingAttendance,
            'participants' => $participants,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'training_session_id' => ['required', 'integer', 'exists:training_sessions,id'],
            'coach_id' => ['nullable', 'required_without:assistant_ids', 'integer', 'exists:coaches,id'],
            'assistant_ids' => ['array'],
            'assistant_ids.*' => ['required', 'integer', 'distinct', 'different:coach_id'],
            'present_student_ids' => ['array'],
            'present_student_ids.*' => ['integer', 'exists:students,id'],
        ], [
            'coach_id.required_without' => 'Pilih minimal satu Head Coach atau Asisten Coach.',
            'assistant_ids.*.different' => 'Head Coach tidak boleh merangkap sebagai asisten.',
            'assistant_ids.*.distinct' => 'Asisten Coach tidak boleh dipilih dua kali.',
        ]);

        $session = TrainingSession::with('attendance')->findOrFail($validated['training_session_id']);
        $user = $request->user();

        if (! $user->canAccessAgeGroup($session->age_group_id)) {
            abort(403, 'Anda tidak ditugaskan pada kelompok umur untuk sesi ini.');
        }

        if ($session->status === 'holiday' && ! $session->attendance) {
            throw ValidationException::withMessages([
                'training_session_id' => 'Sesi berstatus Libur tidak dapat menerima absensi baru.',
            ]);
        }

        $headCoachId = $validated['coach_id'] ?? null;
        $coachAllowed = $headCoachId === null || Coach::query()
            ->where('id', $headCoachId)
            ->where('is_active', true)
            ->whereHas('ageGroups', fn ($q) => $q->where('age_groups.id', $session->age_group_id))
            ->exists();

        if (! $coachAllowed) {
            throw ValidationException::withMessages([
                'coach_id' => 'Pelatih yang dipilih tidak ditugaskan pada kelompok umur ini.',
            ]);
        }

        $assistantIds = array_map('intval', $validated['assistant_ids'] ?? []);
        if (in_array((int) $headCoachId, $assistantIds, true)
            || Coach::where('is_active', true)->whereIn('id', $assistantIds)->count() !== count($assistantIds)) {
            throw ValidationException::withMessages([
                'assistant_ids' => 'Pilih pelatih aktif yang berbeda dari Head Coach.',
            ]);
        }

        $presentIds = array_map('intval', $validated['present_student_ids'] ?? []);

        DB::transaction(function () use ($session, $headCoachId, $presentIds, $assistantIds, $user): void {
            $attendance = Attendance::updateOrCreate(
                ['training_session_id' => $session->id],
                [
                    'coach_id' => $headCoachId,
                    'recorded_by' => $user->id,
                    'recorded_at' => now(),
                ]
            );

            $attendance->assistants()->sync($assistantIds);

            $existingEntries = $attendance->entries()->get();

            if ($existingEntries->isNotEmpty()) {
                foreach ($existingEntries as $entry) {
                    $entry->update([
                        'status' => in_array($entry->student_id, $presentIds, true) ? 'present' : 'absent',
                    ]);
                }
            } else {
                $sessionDateStr = $session->session_date->toDateString();
                $eligibleStudents = Student::query()
                    ->whereHas('membershipHistories', function ($q) use ($session, $sessionDateStr) {
                        $q->where('age_group_id', $session->age_group_id)
                            ->where('start_date', '<=', $sessionDateStr)
                            ->where(function ($sub) use ($sessionDateStr) {
                                $sub->whereNull('end_date')
                                    ->orWhere('end_date', '>=', $sessionDateStr);
                            });
                    })
                    ->orderBy('full_name')
                    ->get();

                foreach ($eligibleStudents as $student) {
                    AttendanceEntry::create([
                        'attendance_id' => $attendance->id,
                        'student_id' => $student->id,
                        'student_name_snapshot' => $student->full_name,
                        'student_nickname_snapshot' => $student->nickname,
                        'status' => in_array($student->id, $presentIds, true) ? 'present' : 'absent',
                    ]);
                }
            }
        });

        return back()->with('success', 'Catatan absensi berhasil disimpan.');
    }
}

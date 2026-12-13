<?php

namespace App\Http\Controllers;

use App\Models\AgeGroup;
use App\Models\TrainingSession;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AttendanceReportController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $request->validate([
            'from' => ['required_with:to', 'date_format:Y-m-d'],
            'to' => ['required_with:from', 'date_format:Y-m-d', 'after_or_equal:from'],
            'age_group_id' => ['nullable', 'integer', 'exists:age_groups,id'],
        ], ['to.after_or_equal' => 'Tanggal akhir tidak boleh sebelum tanggal mulai.']);

        $from = $request->query('from', today()->startOfMonth()->toDateString());
        $to = $request->query('to', today()->endOfMonth()->toDateString());
        $groupId = $request->integer('age_group_id') ?: null;
        $allowed = $request->user()->allowedAgeGroupIds();
        if ($groupId && $allowed !== null && ! in_array($groupId, $allowed, true)) {
            abort(403);
        }

        $groups = AgeGroup::query()
            ->when($allowed !== null, fn ($query) => $query->whereIn('id', $allowed))
            ->orderBy('min_age')->get(['id', 'name']);

        $sessions = TrainingSession::query()
            ->whereIn('age_group_id', $groupId ? [$groupId] : $groups->modelKeys())
            ->whereBetween('session_date', [$from, $to])
            ->where('status', '!=', 'holiday')
            ->has('attendance')
            ->with(['ageGroup', 'attendance.entries', 'attendance.coach', 'attendance.assistants'])
            ->orderByDesc('session_date')->orderByDesc('start_time')->get();

        $students = [];
        $coaches = [];
        foreach ($sessions as $session) {
            $attendance = $session->attendance;
            $detail = [
                'id' => $session->id,
                'date' => $session->session_date->toDateString(),
                'time' => $session->start_time,
                'group' => $session->ageGroup->name,
                'groupId' => $session->age_group_id,
            ];
            foreach ($attendance->entries as $entry) {
                $id = $entry->student_id;
                $students[$id] ??= [
                    'id' => $id, 'name' => $entry->student_name_snapshot,
                    'nickname' => $entry->student_nickname_snapshot,
                    'present' => 0, 'absent' => 0, 'sessions' => [],
                ];
                $students[$id][$entry->status]++;
                $students[$id]['sessions'][] = $detail + ['status' => $entry->status === 'present' ? 'Hadir' : 'Tidak hadir'];
            }

            $team = $attendance->assistants->toBase();
            if ($attendance->coach) {
                $team->push($attendance->coach);
            }
            foreach ($team as $coach) {
                $role = $coach->id === $attendance->coach_id ? 'head' : 'assistant';
                $coaches[$coach->id] ??= [
                    'id' => $coach->id, 'name' => $coach->name,
                    'head' => 0, 'assistant' => 0, 'sessions' => [],
                ];
                $coaches[$coach->id][$role]++;
                $coaches[$coach->id]['sessions'][] = $detail + ['status' => $role === 'head' ? 'Head Coach' : 'Asisten Coach'];
            }
        }

        return Inertia::render('Attendance/Report', [
            'filters' => ['from' => $from, 'to' => $to, 'age_group_id' => $groupId],
            'ageGroups' => $groups,
            'sessionCount' => $sessions->count(),
            'students' => collect($students)->sortBy('name')->values(),
            'coaches' => collect($coaches)->sortBy('name')->values(),
        ]);
    }
}

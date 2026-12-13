<?php

namespace App\Http\Controllers;

use App\Models\AgeGroup;
use App\Models\SppPayment;
use App\Models\SppPaymentAllocation;
use App\Models\Student;
use App\Models\StudentAgeGroupHistory;
use App\Services\StudentMembershipService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class StudentController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $allowedKuIds = $user->allowedAgeGroupIds();

        $search = trim((string) $request->query('search', ''));
        $kuFilter = $request->integer('age_group_id') ?: null;

        if ($kuFilter !== null && $allowedKuIds !== null && ! in_array($kuFilter, $allowedKuIds, true)) {
            abort(403, 'Anda tidak memiliki akses ke kelompok umur ini.');
        }

        $students = Student::query()
            ->with(['currentMembership.ageGroup'])
            ->whereHas('currentMembership', function ($query) use ($allowedKuIds, $kuFilter) {
                if ($allowedKuIds !== null) {
                    $query->whereIn('age_group_id', $allowedKuIds);
                }
                if ($kuFilter !== null) {
                    $query->where('age_group_id', $kuFilter);
                }
            })
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('full_name', 'like', "%{$search}%")
                        ->orWhere('nickname', 'like', "%{$search}%");
                });
            })
            ->orderBy('full_name')
            ->get()
            ->map(fn (Student $student) => [
                'id' => $student->id,
                'full_name' => $student->full_name,
                'nickname' => $student->nickname,
                'birth_date' => $student->birth_date->toDateString(),
                'school_origin' => $student->school_origin,
                'parent_name' => $student->parent_name,
                'parent_phone' => $student->parent_phone,
                'current_age_group' => $student->currentMembership?->ageGroup ? [
                    'id' => $student->currentMembership->ageGroup->id,
                    'name' => $student->currentMembership->ageGroup->name,
                ] : null,
            ]);

        $ageGroups = AgeGroup::query()
            ->when($allowedKuIds !== null, fn ($q) => $q->whereIn('id', $allowedKuIds))
            ->where('is_active', true)
            ->orderBy('min_age')
            ->get(['id', 'name', 'min_age', 'max_age']);

        return Inertia::render('Students/Index', [
            'students' => $students,
            'ageGroups' => $ageGroups,
            'filters' => [
                'search' => $search,
                'age_group_id' => $kuFilter,
            ],
        ]);
    }

    public function create(): Response
    {
        $ageGroups = AgeGroup::query()
            ->where('is_active', true)
            ->orderBy('min_age')
            ->get(['id', 'name', 'min_age', 'max_age']);

        return Inertia::render('Students/Create', [
            'ageGroups' => $ageGroups,
            'defaultRegisteredAt' => now()->toDateString(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'full_name' => ['required', 'string', 'max:255'],
            'nickname' => ['required', 'string', 'max:100'],
            'birth_place' => ['required', 'string', 'max:120'],
            'birth_date' => ['required', 'date', 'before_or_equal:today'],
            'address' => ['required', 'string'],
            'school_origin' => ['required', 'string', 'max:255'],
            'parent_name' => ['required', 'string', 'max:255'],
            'parent_phone' => ['required', 'string', 'max:30', 'regex:/^[0-9+\-\s]+$/'],
            'registered_at' => ['required', 'date'],
            'age_group_id' => [
                'required',
                'integer',
                Rule::exists('age_groups', 'id')->where('is_active', true),
            ],
        ], [
            'birth_date.before_or_equal' => 'Tanggal lahir tidak boleh di masa depan.',
            'parent_phone.regex' => 'Nomor kontak orang tua hanya boleh berisi angka, spasi, + atau -.',
        ]);

        $student = DB::transaction(function () use ($validated) {
            $student = Student::create([
                'full_name' => $validated['full_name'],
                'nickname' => $validated['nickname'],
                'birth_place' => $validated['birth_place'],
                'birth_date' => $validated['birth_date'],
                'address' => $validated['address'],
                'school_origin' => $validated['school_origin'],
                'parent_name' => $validated['parent_name'],
                'parent_phone' => $validated['parent_phone'],
                'registered_at' => $validated['registered_at'],
            ]);

            StudentAgeGroupHistory::create([
                'student_id' => $student->id,
                'age_group_id' => $validated['age_group_id'],
                'start_date' => $validated['registered_at'],
                'end_date' => null,
                'notes' => 'Pendaftaran awal',
            ]);

            return $student;
        });

        return redirect()->route('students.show', $student)
            ->with('success', 'Data siswa berhasil disimpan.');
    }

    public function show(Request $request, Student $student): Response
    {
        $user = $request->user();
        $student->load(['currentMembership.ageGroup', 'membershipHistories.ageGroup']);

        $currentKuId = $student->currentMembership?->age_group_id;
        if ($user->isCoach() && (! $currentKuId || ! $user->canAccessAgeGroup($currentKuId))) {
            abort(403, 'Anda tidak memiliki akses ke profil siswa ini.');
        }

        $activeAgeGroups = AgeGroup::query()
            ->where('is_active', true)
            ->orderBy('min_age')
            ->get(['id', 'name', 'min_age', 'max_age']);

        if ($user->isAdmin()) {
            $payments = $student->sppPayments()->with('allocations.bill')->get()
                ->map(fn (SppPayment $payment): array => [
                    'id' => $payment->id,
                    'payment_date' => $payment->payment_date->toDateString(),
                    'total_amount' => $payment->total_amount,
                    'method' => $payment->method,
                    'notes' => $payment->notes,
                    'allocations' => $payment->allocations->map(fn (SppPaymentAllocation $alloc): array => [
                        'id' => $alloc->id,
                        'year' => $alloc->bill->year,
                        'month' => $alloc->bill->month,
                        'amount' => $alloc->amount,
                    ])->values(),
                ])
                ->values();
        }

        return Inertia::render('Students/Show', [
            ...isset($payments) ? ['payments' => $payments] : [],
            'student' => [
                'id' => $student->id,
                'full_name' => $student->full_name,
                'nickname' => $student->nickname,
                'birth_place' => $student->birth_place,
                'birth_date' => $student->birth_date->toDateString(),
                'address' => $student->address,
                'school_origin' => $student->school_origin,
                'parent_name' => $student->parent_name,
                'parent_phone' => $student->parent_phone,
                'registered_at' => $student->registered_at->toDateString(),
                'current_age_group' => $student->currentMembership?->ageGroup ? [
                    'id' => $student->currentMembership->ageGroup->id,
                    'name' => $student->currentMembership->ageGroup->name,
                    'start_date' => $student->currentMembership->start_date->toDateString(),
                ] : null,
                'membership_histories' => $student->membershipHistories->map(fn ($history) => [
                    'id' => $history->id,
                    'age_group_id' => $history->age_group_id,
                    'age_group_name' => $history->ageGroup->name,
                    'age_group_is_active' => $history->ageGroup->is_active,
                    'start_date' => $history->start_date->toDateString(),
                    'end_date' => $history->end_date?->toDateString(),
                    'notes' => $history->notes,
                ])->values(),
            ],
            'activeAgeGroups' => $activeAgeGroups,
        ]);
    }

    public function update(Request $request, Student $student): RedirectResponse
    {
        $validated = $request->validate([
            'full_name' => ['required', 'string', 'max:255'],
            'nickname' => ['required', 'string', 'max:100'],
            'birth_place' => ['required', 'string', 'max:120'],
            'birth_date' => ['required', 'date', 'before_or_equal:today'],
            'address' => ['required', 'string'],
            'school_origin' => ['required', 'string', 'max:255'],
            'parent_name' => ['required', 'string', 'max:255'],
            'parent_phone' => ['required', 'string', 'max:30', 'regex:/^[0-9+\-\s]+$/'],
        ], [
            'birth_date.before_or_equal' => 'Tanggal lahir tidak boleh di masa depan.',
        ]);

        $student->update($validated);

        return back()->with('success', 'Profil siswa berhasil diperbarui.');
    }

    public function transfer(
        Request $request,
        Student $student,
        StudentMembershipService $membershipService
    ): RedirectResponse {
        $validated = $request->validate([
            'age_group_id' => [
                'required',
                'integer',
                Rule::exists('age_groups', 'id')->where('is_active', true),
            ],
            'effective_date' => ['required', 'date'],
            'notes' => ['nullable', 'string', 'max:255'],
        ]);

        $membershipService->transfer(
            $student,
            (int) $validated['age_group_id'],
            $validated['effective_date'],
            $validated['notes'] ?? null,
        );

        return back()->with('success', 'Perpindahan kelompok umur siswa berhasil disimpan.');
    }
}

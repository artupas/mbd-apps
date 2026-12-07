<?php

namespace App\Http\Controllers;

use App\Models\AgeGroup;
use App\Models\Coach;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class CoachController extends Controller
{
    public function index(): Response
    {
        $coaches = Coach::query()
            ->with(['user:id,email', 'ageGroups:id,name,is_active'])
            ->orderBy('name')
            ->get()
            ->map(fn (Coach $coach) => [
                'id' => $coach->id,
                'name' => $coach->name,
                'phone' => $coach->phone,
                'email' => $coach->user?->email,
                'is_active' => $coach->is_active,
                'age_group_ids' => $coach->ageGroups->pluck('id')->all(),
                'age_groups' => $coach->ageGroups->map(fn ($ag) => [
                    'id' => $ag->id,
                    'name' => $ag->name,
                    'is_active' => $ag->is_active,
                ])->values(),
            ]);

        $ageGroups = AgeGroup::query()
            ->where('is_active', true)
            ->orderBy('min_age')
            ->get(['id', 'name']);

        return Inertia::render('Coaches/Index', [
            'coaches' => $coaches,
            'ageGroups' => $ageGroups,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:30'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:6'],
            'age_group_ids' => ['array'],
            'age_group_ids.*' => ['integer', 'exists:age_groups,id'],
            'is_active' => ['boolean'],
        ]);

        DB::transaction(function () use ($validated) {
            $user = User::create([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'password' => Hash::make($validated['password']),
                'role' => 'coach',
            ]);

            $coach = Coach::create([
                'user_id' => $user->id,
                'name' => $validated['name'],
                'phone' => $validated['phone'] ?? null,
                'is_active' => $validated['is_active'] ?? true,
            ]);

            $coach->ageGroups()->sync($validated['age_group_ids'] ?? []);
        });

        return back()->with('success', 'Data pelatih berhasil ditambahkan.');
    }

    public function update(Request $request, Coach $coach): RedirectResponse
    {
        $userId = $coach->user_id;

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:30'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($userId)],
            'password' => ['nullable', 'string', 'min:6'],
            'age_group_ids' => ['array'],
            'age_group_ids.*' => ['integer', 'exists:age_groups,id'],
            'is_active' => ['boolean'],
        ]);

        DB::transaction(function () use ($coach, $validated) {
            if ($coach->user) {
                $userUpdates = [
                    'name' => $validated['name'],
                    'email' => $validated['email'],
                ];
                if (! empty($validated['password'])) {
                    $userUpdates['password'] = Hash::make($validated['password']);
                }
                $coach->user->update($userUpdates);
            }

            $coach->update([
                'name' => $validated['name'],
                'phone' => $validated['phone'] ?? null,
                'is_active' => $validated['is_active'] ?? $coach->is_active,
            ]);

            $coach->ageGroups()->sync($validated['age_group_ids'] ?? []);
        });

        return back()->with('success', 'Data pelatih berhasil diperbarui.');
    }

    public function toggle(Coach $coach): RedirectResponse
    {
        $coach->update(['is_active' => ! $coach->is_active]);

        return back()->with('success', 'Status pelatih berhasil diperbarui.');
    }
}

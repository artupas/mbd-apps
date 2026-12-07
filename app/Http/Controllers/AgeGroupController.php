<?php

namespace App\Http\Controllers;

use App\Models\AgeGroup;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AgeGroupController extends Controller
{
    public function index(): Response
    {
        $ageGroups = AgeGroup::query()
            ->withCount([
                'membershipHistories as active_students_count' => fn ($q) => $q->whereNull('end_date'),
                'coaches as coaches_count',
            ])
            ->orderBy('min_age')
            ->orderBy('name')
            ->get();

        return Inertia::render('AgeGroups/Index', [
            'ageGroups' => $ageGroups,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:50', 'unique:age_groups,name'],
            'min_age' => ['required', 'integer', 'min:3', 'max:25'],
            'max_age' => ['required', 'integer', 'gte:min_age', 'max:30'],
            'is_active' => ['boolean'],
        ], [
            'max_age.gte' => 'Batas usia maksimum harus lebih besar atau sama dengan batas usia minimum.',
        ]);

        AgeGroup::create([
            'name' => $validated['name'],
            'min_age' => $validated['min_age'],
            'max_age' => $validated['max_age'],
            'is_active' => $validated['is_active'] ?? true,
        ]);

        return back()->with('success', 'Kelompok umur berhasil ditambahkan.');
    }

    public function update(Request $request, AgeGroup $ageGroup): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:50', Rule::unique('age_groups', 'name')->ignore($ageGroup->id)],
            'min_age' => ['required', 'integer', 'min:3', 'max:25'],
            'max_age' => ['required', 'integer', 'gte:min_age', 'max:30'],
            'is_active' => ['boolean'],
        ], [
            'max_age.gte' => 'Batas usia maksimum harus lebih besar atau sama dengan batas usia minimum.',
        ]);

        $ageGroup->update($validated);

        return back()->with('success', 'Kelompok umur berhasil diperbarui.');
    }

    public function toggle(AgeGroup $ageGroup): RedirectResponse
    {
        $ageGroup->update(['is_active' => ! $ageGroup->is_active]);

        $statusText = $ageGroup->is_active ? 'diaktifkan' : 'dinonaktifkan';

        return back()->with('success', "Kelompok umur {$ageGroup->name} berhasil {$statusText}.");
    }
}

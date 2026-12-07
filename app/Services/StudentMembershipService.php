<?php

namespace App\Services;

use App\Models\AgeGroup;
use App\Models\Student;
use App\Models\StudentAgeGroupHistory;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class StudentMembershipService
{
    /**
     * @return array{age: int, matching_ids: array<int>, auto_selected_id: int|null}
     */
    public function suggestAgeGroups(string $birthDate, string $referenceDate): array
    {
        $birth = Carbon::parse($birthDate)->startOfDay();
        $ref = Carbon::parse($referenceDate)->startOfDay();
        $age = (int) $birth->diffInYears($ref);

        $matchingIds = AgeGroup::query()
            ->where('is_active', true)
            ->where('min_age', '<=', $age)
            ->where('max_age', '>=', $age)
            ->orderBy('min_age')
            ->pluck('id')
            ->all();

        return [
            'age' => $age,
            'matching_ids' => $matchingIds,
            'auto_selected_id' => count($matchingIds) === 1 ? $matchingIds[0] : null,
        ];
    }

    public function transfer(Student $student, int $newAgeGroupId, string $effectiveDate, ?string $notes = null): StudentAgeGroupHistory
    {
        return DB::transaction(function () use ($student, $newAgeGroupId, $effectiveDate, $notes) {
            $effective = Carbon::parse($effectiveDate)->startOfDay();
            $effectiveStr = $effective->toDateString();

            $active = StudentAgeGroupHistory::query()
                ->where('student_id', $student->id)
                ->whereNull('end_date')
                ->lockForUpdate()
                ->first();

            if ($active) {
                if ($active->age_group_id === $newAgeGroupId) {
                    throw ValidationException::withMessages([
                        'age_group_id' => 'Siswa sudah berada di kelompok umur tersebut.',
                    ]);
                }

                if ($effectiveStr <= $active->start_date->toDateString()) {
                    throw ValidationException::withMessages([
                        'effective_date' => 'Tanggal efektif harus setelah tanggal mulai keanggotaan aktif (' . $active->start_date->toDateString() . ').',
                    ]);
                }

                $active->update([
                    'end_date' => $effective->copy()->subDay()->toDateString(),
                ]);
            }

            $overlapping = StudentAgeGroupHistory::query()
                ->where('student_id', $student->id)
                ->where(function ($query) use ($effectiveStr) {
                    $query->where('start_date', '>=', $effectiveStr)
                        ->orWhere(function ($q) use ($effectiveStr) {
                            $q->whereNotNull('end_date')
                                ->where('end_date', '>=', $effectiveStr);
                        });
                })
                ->exists();

            if ($overlapping) {
                throw ValidationException::withMessages([
                    'effective_date' => 'Periode keanggotaan tidak boleh tumpang tindih dengan riwayat yang sudah ada.',
                ]);
            }

            return StudentAgeGroupHistory::create([
                'student_id' => $student->id,
                'age_group_id' => $newAgeGroupId,
                'start_date' => $effectiveStr,
                'end_date' => null,
                'notes' => $notes,
            ]);
        });
    }
}

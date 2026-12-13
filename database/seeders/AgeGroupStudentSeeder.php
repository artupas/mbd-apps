<?php

namespace Database\Seeders;

use App\Models\AgeGroup;
use App\Models\Student;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class AgeGroupStudentSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function (): void {
            if (! AgeGroup::where('name', 'KU-10')->exists()) {
                AgeGroup::where('name', 'KU-9')->where('min_age', 6)->where('max_age', 9)
                    ->update(['name' => 'KU-10']);
            }

            foreach ([10 => 6, 12 => 11, 15 => 13] as $maximum => $minimum) {
                $group = AgeGroup::updateOrCreate(
                    ['name' => "KU-{$maximum}"],
                    ['min_age' => $minimum, 'max_age' => $maximum, 'is_active' => true]
                );

                $this->seedStudents($group);
            }
        });
    }

    /** @return Builder<Student> */
    public static function sampleStudents(): Builder
    {
        $phones = [];
        foreach ([10, 12, 15] as $maximum) {
            foreach (range(1, 20) as $number) {
                $phones[] = self::samplePhone($maximum, $number);
            }
        }

        return Student::whereIn('parent_phone', $phones)->where('parent_name', 'like', 'Wali %');
    }

    private static function samplePhone(int $maximum, int $number): string
    {
        return sprintf('08000000%02d%02d', $maximum, $number);
    }

    private function seedStudents(AgeGroup $group): void
    {
        $names = ['Aditya', 'Bella', 'Citra', 'Dimas', 'Eka', 'Farhan', 'Gita', 'Hadi', 'Intan', 'Joko',
            'Kirana', 'Lutfi', 'Maya', 'Naufal', 'Olivia', 'Putra', 'Ratih', 'Satria', 'Tiara', 'Yoga'];
        $surnames = ['Wijaya', 'Santoso', 'Kusuma', 'Setiawan', 'Utama', 'Permana', 'Pratama'];
        $registeredAt = today()->startOfMonth();

        foreach ($names as $index => $name) {
            $surname = $surnames[($index + $group->max_age) % count($surnames)];
            $age = $group->min_age + $index % ($group->max_age - $group->min_age + 1);
            $student = Student::firstOrCreate([
                'full_name' => "{$name} {$surname}",
                'parent_phone' => self::samplePhone($group->max_age, $index + 1),
            ], [
                'nickname' => $name,
                'birth_place' => 'Jakarta',
                'birth_date' => today()->subYearsNoOverflow($age)->subDays($index * 15),
                'address' => 'Jl. Melati No. '.($index + 1).', Jakarta',
                'school_origin' => $age < 12 ? 'SD Nusantara' : 'SMP Nusantara',
                'parent_name' => 'Wali '.$name.' '.$surname,
                'registered_at' => $registeredAt,
            ]);

            if ($student->wasRecentlyCreated) {
                $student->membershipHistories()->create([
                    'age_group_id' => $group->id,
                    'start_date' => $registeredAt,
                    'notes' => 'Pendaftaran awal',
                ]);
            }
        }
    }
}

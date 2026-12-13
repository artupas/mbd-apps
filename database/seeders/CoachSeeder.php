<?php

namespace Database\Seeders;

use App\Models\AgeGroup;
use App\Models\Coach;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class CoachSeeder extends Seeder
{
    public function run(): void
    {
        $groups = AgeGroup::pluck('id', 'name');
        $coaches = [
            ['Budi', 'pelatih', '081234567890', ['KU-10', 'KU-12']],
            ['Raka', 'raka', '081298765432', ['KU-15']],
            ['Andi', 'andi', '080000001001', ['KU-10']],
            ['Dewi', 'dewi', '080000001002', ['KU-10']],
            ['Bayu', 'bayu', '080000001003', ['KU-10']],
            ['Nadia', 'nadia', '080000001004', ['KU-12']],
            ['Fajar', 'fajar', '080000001005', ['KU-12']],
            ['Putri', 'putri', '080000001006', ['KU-12']],
            ['Arif', 'arif', '080000001007', ['KU-15']],
            ['Dian', 'dian', '080000001008', ['KU-15']],
            ['Reza', 'reza', '080000001009', ['KU-15']],
            ['Sinta', 'sinta', '080000001010', ['KU-15']],
        ];

        DB::transaction(function () use ($coaches, $groups): void {
            foreach ($coaches as [$name, $username, $phone, $ageGroups]) {
                $user = User::firstOrCreate(
                    ['email' => "{$username}@mbd.my.id", 'role' => 'coach'],
                    fn (): array => ['name' => "Coach {$name}", 'password' => Hash::make('password')]
                );

                $coach = Coach::firstOrCreate(
                    ['user_id' => $user->id],
                    ['name' => "Coach {$name}", 'phone' => $phone, 'is_active' => true]
                );

                if ($coach->wasRecentlyCreated) {
                    $coach->ageGroups()->attach(array_map(fn (string $group): int => $groups[$group], $ageGroups));
                }
            }
        });
    }
}

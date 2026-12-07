<?php

namespace Database\Seeders;

use App\Models\AgeGroup;
use App\Models\Coach;
use App\Models\SppSetting;
use App\Models\TrainingSchedule;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::updateOrCreate(
            ['email' => 'admin@mbd.my.id'],
            [
                'name' => 'Admin MBD',
                'password' => Hash::make('password'),
                'role' => 'admin',
            ]
        );

        $coachUser = User::updateOrCreate(
            ['email' => 'pelatih@mbd.my.id'],
            [
                'name' => 'Coach Budi',
                'password' => Hash::make('password'),
                'role' => 'coach',
            ]
        );

        $ku9 = AgeGroup::updateOrCreate(
            ['name' => 'KU-9'],
            ['min_age' => 6, 'max_age' => 9, 'is_active' => true]
        );
        $ku12 = AgeGroup::updateOrCreate(
            ['name' => 'KU-12'],
            ['min_age' => 10, 'max_age' => 12, 'is_active' => true]
        );
        $ku15 = AgeGroup::updateOrCreate(
            ['name' => 'KU-15'],
            ['min_age' => 13, 'max_age' => 15, 'is_active' => true]
        );

        $coachBudi = Coach::updateOrCreate(
            ['user_id' => $coachUser->id],
            ['name' => 'Coach Budi', 'phone' => '081234567890', 'is_active' => true]
        );
        $coachBudi->ageGroups()->syncWithoutDetaching([$ku9->id, $ku12->id]);

        $coachRakaUser = User::updateOrCreate(
            ['email' => 'raka@mbd.my.id'],
            [
                'name' => 'Coach Raka',
                'password' => Hash::make('password'),
                'role' => 'coach',
            ]
        );
        $coachRaka = Coach::updateOrCreate(
            ['user_id' => $coachRakaUser->id],
            ['name' => 'Coach Raka', 'phone' => '081298765432', 'is_active' => true]
        );
        $coachRaka->ageGroups()->syncWithoutDetaching([$ku15->id]);

        if (! SppSetting::query()->exists()) {
            SppSetting::create([
                'default_monthly_fee' => 250000,
                'updated_by' => $admin->id,
            ]);
        }

        $schedules = [
            ['age_group_id' => $ku9->id, 'day_of_week' => 6, 'start_time' => '08:00', 'end_time' => '09:30', 'location' => 'GOR Basket MBD Lapangan A'],
            ['age_group_id' => $ku12->id, 'day_of_week' => 6, 'start_time' => '09:30', 'end_time' => '11:00', 'location' => 'GOR Basket MBD Lapangan A'],
            ['age_group_id' => $ku15->id, 'day_of_week' => 6, 'start_time' => '15:30', 'end_time' => '17:30', 'location' => 'GOR Basket MBD Lapangan B'],
        ];

        foreach ($schedules as $item) {
            TrainingSchedule::firstOrCreate(
                [
                    'age_group_id' => $item['age_group_id'],
                    'day_of_week' => $item['day_of_week'],
                    'start_time' => $item['start_time'],
                ],
                [
                    'end_time' => $item['end_time'],
                    'location' => $item['location'],
                    'admin_contact_name' => 'Admin MBD',
                    'admin_contact_phone' => '081122334455',
                    'is_active' => true,
                    'effective_from' => now()->startOfMonth()->toDateString(),
                ]
            );
        }
    }
}

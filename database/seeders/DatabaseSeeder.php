<?php

namespace Database\Seeders;

use App\Models\AgeGroup;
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

        $this->call([AgeGroupStudentSeeder::class, CoachSeeder::class]);
        $groups = AgeGroup::all()->keyBy('name');
        $ku10 = $groups['KU-10'];
        $ku12 = $groups['KU-12'];
        $ku15 = $groups['KU-15'];

        if (! SppSetting::query()->exists()) {
            SppSetting::create([
                'default_monthly_fee' => 250000,
                'updated_by' => $admin->id,
            ]);
        }

        $schedules = [
            ['age_group_id' => $ku10->id, 'day_of_week' => 6, 'start_time' => '08:00', 'end_time' => '09:30', 'location' => 'GOR Basket MBD Lapangan A'],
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

        if (app()->environment('local', 'testing')) {
            $this->call([AttendanceSeeder::class, SppPaymentSeeder::class]);
        }
    }
}

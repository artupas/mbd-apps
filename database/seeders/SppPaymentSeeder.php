<?php

namespace Database\Seeders;

use App\Models\SppSetting;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class SppPaymentSeeder extends Seeder
{
    public function run(): void
    {
        $today = today();
        $admin = User::where('email', 'admin@mbd.my.id')->firstOrFail();
        $fee = SppSetting::currentFee();
        $students = AgeGroupStudentSeeder::sampleStudents()
            ->whereDate('registered_at', '<=', $today)
            ->whereHas('currentMembership')
            ->whereDoesntHave('sppBills', fn ($query) => $query->where('year', $today->year)->where('month', $today->month))
            ->get();

        DB::transaction(function () use ($students, $fee, $today, $admin): void {
            foreach ($students as $student) {
                $bill = $student->sppBills()->create([
                    'year' => $today->year,
                    'month' => $today->month,
                    'amount' => $fee,
                    'notes' => 'Tagihan contoh',
                ]);

                $scenario = $student->id % 5;
                if ($scenario === 0) {
                    continue;
                }

                $amount = $scenario === 1 ? intdiv($fee, 2) : $fee;
                $date = $today->copy()->day(1 + $student->id % $today->day);
                $payment = $student->sppPayments()->create([
                    'payment_date' => $date->max($student->registered_at),
                    'total_amount' => $amount,
                    'method' => $student->id % 2 === 0 ? 'Tunai' : 'Transfer',
                    'notes' => 'Pembayaran contoh',
                    'recorded_by' => $admin->id,
                ]);
                $payment->allocations()->create(['spp_bill_id' => $bill->id, 'amount' => $amount]);
            }
        });
    }
}

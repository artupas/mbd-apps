<?php

namespace Tests\Feature;

use App\Models\Attendance;
use App\Models\SppBill;
use App\Models\SppPayment;
use Database\Seeders\AttendanceSeeder;
use Database\Seeders\SppPaymentSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OperationalSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_sample_records_use_completed_sessions_and_preserve_corrections_on_rerun(): void
    {
        $this->travelTo(now()->setDate(2026, 12, 13));
        $this->seed();
        $this->assertDatabaseCount('attendances', 6);
        $this->assertDatabaseCount('attendance_entries', 120);
        $this->assertDatabaseCount('spp_bills', 60);
        $this->assertEqualsCanonicalizing(['Lunas', 'Sebagian', 'Belum Bayar'],
            SppBill::with('allocations')->get()->map(fn (SppBill $bill): string => $bill->statusLabel())->unique()->values()->all());
        $entry = Attendance::firstOrFail()->entries()->firstOrFail();
        $entry->update(['status' => $entry->status === 'present' ? 'absent' : 'present']);
        $payments = SppPayment::with('allocations')->get();
        $this->assertEqualsCanonicalizing(['Tunai', 'Transfer'], $payments->pluck('method')->unique()->values()->all());
        foreach ($payments as $payment) {
            $this->assertSame($payment->total_amount, $payment->allocations->sum('amount'));
        }
        $this->seed([AttendanceSeeder::class, SppPaymentSeeder::class]);
        $this->assertSame($entry->status, $entry->fresh()->status);
        $this->assertDatabaseCount('spp_payments', $payments->count());
        $this->assertDatabaseCount('attendance_entries', 120);
    }
}

<?php

namespace Tests\Feature;

use App\Models\AgeGroup;
use App\Models\Attendance;
use App\Models\Coach;
use App\Models\SppBill;
use App\Models\SppSetting;
use App\Models\Student;
use App\Models\StudentAgeGroupHistory;
use App\Models\TrainingSchedule;
use App\Models\TrainingSession;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class BasketballAppTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;
    private User $coachKu9User;
    private Coach $coachKu9;
    private AgeGroup $ku9;
    private AgeGroup $ku12;
    private AgeGroup $ku15;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create([
            'name' => 'Admin MBD',
            'email' => 'admin@test.local',
            'role' => 'admin',
        ]);

        $this->ku9 = AgeGroup::create(['name' => 'KU-9', 'min_age' => 6, 'max_age' => 9, 'is_active' => true]);
        $this->ku12 = AgeGroup::create(['name' => 'KU-12', 'min_age' => 10, 'max_age' => 12, 'is_active' => true]);
        $this->ku15 = AgeGroup::create(['name' => 'KU-15', 'min_age' => 13, 'max_age' => 15, 'is_active' => true]);

        $this->coachKu9User = User::factory()->create([
            'name' => 'Coach Sembilan',
            'email' => 'coach9@test.local',
            'role' => 'coach',
        ]);
        $this->coachKu9 = Coach::create([
            'user_id' => $this->coachKu9User->id,
            'name' => 'Coach Sembilan',
            'phone' => '081200000009',
            'is_active' => true,
        ]);
        $this->coachKu9->ageGroups()->attach($this->ku9->id);

        SppSetting::create(['default_monthly_fee' => 250000, 'updated_by' => $this->admin->id]);
    }

    public function test_unauthenticated_users_are_redirected_and_public_schedule_is_open_without_internal_data(): void
    {
        $this->get('/dashboard')->assertRedirect('/login');
        $this->get('/students')->assertRedirect('/login');
        $this->get('/attendance')->assertRedirect('/login');
        $this->get('/spp')->assertRedirect('/login');

        TrainingSchedule::create([
            'age_group_id' => $this->ku12->id,
            'day_of_week' => Carbon::today()->dayOfWeekIso,
            'start_time' => '09:00',
            'end_time' => '11:00',
            'location' => 'GOR MBD',
            'admin_contact_name' => 'Admin Jadwal',
            'admin_contact_phone' => '081199887766',
            'is_active' => true,
            'effective_from' => Carbon::today()->toDateString(),
        ]);

        $this->get('/jadwal?ku=' . $this->ku12->id)
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Public/Schedule')
                ->has('ageGroups', 3)
                ->where('adminContact.name', 'Admin Jadwal')
                ->where('adminContact.phone', '081199887766')
                ->missing('students')
                ->missing('attendances')
                ->missing('sppBills')
            );
    }

    public function test_coach_cannot_access_admin_routes_or_unassigned_ku(): void
    {
        $this->actingAs($this->coachKu9User);

        $this->get('/age-groups')->assertForbidden();
        $this->get('/coaches')->assertForbidden();
        $this->get('/spp')->assertForbidden();
        $this->get('/students/create')->assertForbidden();

        // Coach KU-9 cannot view KU-15 student or attendance
        $studentKu15 = Student::create([
            'full_name' => 'Siswa Lima Belas',
            'nickname' => 'Lima',
            'birth_place' => 'Jakarta',
            'birth_date' => '2012-01-10',
            'address' => 'Jl. Basket',
            'school_origin' => 'SMP 1',
            'parent_name' => 'Wali Lima',
            'parent_phone' => '081234567890',
            'registered_at' => '2026-06-01',
        ]);
        StudentAgeGroupHistory::create([
            'student_id' => $studentKu15->id,
            'age_group_id' => $this->ku15->id,
            'start_date' => '2026-06-01',
        ]);

        $this->get('/students/' . $studentKu15->id)->assertForbidden();
        $this->get('/attendance?age_group_id=' . $this->ku15->id)->assertForbidden();

        $sessionKu15 = TrainingSession::create([
            'age_group_id' => $this->ku15->id,
            'session_date' => Carbon::today()->toDateString(),
            'start_time' => '15:00',
            'location' => 'GOR B',
            'status' => 'scheduled',
        ]);

        $this->put('/schedules/sessions/' . $sessionKu15->id, [
            'status' => 'holiday',
        ])->assertForbidden();
    }

    public function test_student_registration_override_ku_preserves_leading_zero_and_membership_transfer(): void
    {
        $this->actingAs($this->admin);

        // Age 11 (suggests KU-12), operator overrides to KU-15
        $response = $this->post('/students', [
            'full_name' => 'Rafi Pratama',
            'nickname' => 'Rafi',
            'birth_place' => 'Bandung',
            'birth_date' => '2015-05-01',
            'address' => 'Jl. Merdeka No. 1',
            'school_origin' => 'SDN 01',
            'parent_name' => 'Budi Pratama',
            'parent_phone' => '081234567890',
            'registered_at' => '2026-06-01',
            'age_group_id' => $this->ku15->id,
        ]);

        $student = Student::where('full_name', 'Rafi Pratama')->firstOrFail();
        $response->assertRedirect('/students/' . $student->id);
        $this->assertSame('081234567890', $student->parent_phone);
        $this->assertSame($this->ku15->id, $student->currentMembership->age_group_id);

        // Transfer to KU-12 effective 2026-07-01
        $this->post("/students/{$student->id}/transfer", [
            'age_group_id' => $this->ku12->id,
            'effective_date' => '2026-07-01',
            'notes' => 'Penyesuaian kelas',
        ])->assertRedirect();

        $histories = $student->membershipHistories()->reorder('start_date')->get();
        $this->assertCount(2, $histories);
        $this->assertSame('2026-06-01', $histories[0]->start_date->toDateString());
        $this->assertSame('2026-06-30', $histories[0]->end_date->toDateString());
        $this->assertSame($this->ku15->id, $histories[0]->age_group_id);

        $this->assertSame('2026-07-01', $histories[1]->start_date->toDateString());
        $this->assertNull($histories[1]->end_date);
        $this->assertSame($this->ku12->id, $histories[1]->age_group_id);
    }

    public function test_attendance_uses_session_date_membership_handles_9_of_12_and_blocks_holiday(): void
    {
        $this->actingAs($this->admin);

        $coach12 = Coach::create([
            'name' => 'Coach Dua Belas',
            'phone' => '081200000012',
            'is_active' => true,
        ]);
        $coach12->ageGroups()->attach($this->ku12->id);

        // Create 12 students in KU-12 as of 2026-06-01
        $students = [];
        for ($i = 1; $i <= 12; $i++) {
            $s = Student::create([
                'full_name' => "Siswa {$i}",
                'nickname' => "P{$i}",
                'birth_place' => 'Surabaya',
                'birth_date' => '2015-01-01',
                'address' => 'Jl. Pemuda',
                'school_origin' => 'SDN 1',
                'parent_name' => "Wali {$i}",
                'parent_phone' => '08111111111',
                'registered_at' => '2026-06-01',
            ]);
            StudentAgeGroupHistory::create([
                'student_id' => $s->id,
                'age_group_id' => $this->ku12->id,
                'start_date' => '2026-06-01',
            ]);
            $students[] = $s;
        }

        // Transfer student #1 from KU-12 to KU-15 effective 2026-07-01
        $this->post("/students/{$students[0]->id}/transfer", [
            'age_group_id' => $this->ku15->id,
            'effective_date' => '2026-07-01',
        ]);

        // Create session on 2026-06-28 for KU-12
        $sessionJune28 = TrainingSession::create([
            'age_group_id' => $this->ku12->id,
            'session_date' => '2026-06-28',
            'start_time' => '09:00',
            'location' => 'GOR A',
            'status' => 'scheduled',
        ]);

        // Opening attendance on 2026-06-28 still includes student #1 (12 participants total)
        $this->get("/attendance?date=2026-06-28&age_group_id={$this->ku12->id}&session_id={$sessionJune28->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Attendance/Index')
                ->has('participants', 12)
            );

        // Mark 9 present
        $presentIds = collect($students)->take(9)->pluck('id')->all();
        $this->post('/attendance', [
            'training_session_id' => $sessionJune28->id,
            'coach_id' => $coach12->id,
            'present_student_ids' => $presentIds,
        ])->assertRedirect();

        $attendance = Attendance::where('training_session_id', $sessionJune28->id)->firstOrFail();
        $this->assertSame(9, $attendance->entries()->where('status', 'present')->count());
        $this->assertSame(3, $attendance->entries()->where('status', 'absent')->count());

        // Re-submitting correction updates same record (no duplicate)
        $this->post('/attendance', [
            'training_session_id' => $sessionJune28->id,
            'coach_id' => $coach12->id,
            'present_student_ids' => collect($students)->take(10)->pluck('id')->all(),
        ])->assertRedirect();

        $this->assertSame(1, Attendance::where('training_session_id', $sessionJune28->id)->count());
        $this->assertSame(10, $attendance->entries()->where('status', 'present')->count());

        // Holiday session blocks new attendance
        $holidaySession = TrainingSession::create([
            'age_group_id' => $this->ku12->id,
            'session_date' => '2026-07-04',
            'start_time' => '09:00',
            'location' => 'GOR A',
            'status' => 'holiday',
        ]);

        $this->post('/attendance', [
            'training_session_id' => $holidaySession->id,
            'coach_id' => $coach12->id,
            'present_student_ids' => [],
        ])->assertSessionHasErrors('training_session_id');
    }

    public function test_two_sessions_same_date_and_relocated_override_only_affects_selected_date(): void
    {
        $this->actingAs($this->admin);

        $saturday1 = Carbon::today()->next(Carbon::SATURDAY);
        $saturday2 = $saturday1->copy()->addWeek();

        $schedule = TrainingSchedule::create([
            'age_group_id' => $this->ku12->id,
            'day_of_week' => Carbon::SATURDAY,
            'start_time' => '09:00',
            'end_time' => '11:00',
            'location' => 'GOR Rutin',
            'admin_contact_name' => 'Admin',
            'admin_contact_phone' => '0811112222',
            'is_active' => true,
            'effective_from' => Carbon::today()->toDateString(),
        ]);

        // Load public schedule so sessions materialize
        $this->get('/jadwal?ku=' . $this->ku12->id)->assertOk();

        $session1 = TrainingSession::where('age_group_id', $this->ku12->id)
            ->whereDate('session_date', $saturday1->toDateString())
            ->firstOrFail();

        // Add a second session on the same Saturday
        $this->post('/schedules/sessions', [
            'age_group_id' => $this->ku12->id,
            'session_date' => $saturday1->toDateString(),
            'start_time' => '15:00',
            'end_time' => '17:00',
            'location' => 'GOR Tambahan',
        ])->assertRedirect();

        $this->assertSame(
            2,
            TrainingSession::where('age_group_id', $this->ku12->id)
                ->whereDate('session_date', $saturday1->toDateString())
                ->count()
        );

        // Relocate only session1
        $this->put('/schedules/sessions/' . $session1->id, [
            'status' => 'relocated',
            'override_location' => 'GOR Pengganti Sementara',
        ])->assertRedirect();

        $session2 = TrainingSession::where('age_group_id', $this->ku12->id)
            ->whereDate('session_date', $saturday2->toDateString())
            ->firstOrFail();

        $this->assertSame('GOR Pengganti Sementara', $session1->fresh()->effectiveLocation());
        $this->assertSame('GOR Rutin', $session2->fresh()->effectiveLocation());
    }

    public function test_spp_non_consecutive_months_partial_accumulation_and_cross_year(): void
    {
        $this->actingAs($this->admin);

        $student = Student::create([
            'full_name' => 'Siti Aminah',
            'nickname' => 'Siti',
            'birth_place' => 'Malang',
            'birth_date' => '2014-03-10',
            'address' => 'Jl. Ijen',
            'school_origin' => 'SDN 2',
            'parent_name' => 'Ahmad',
            'parent_phone' => '081333444555',
            'registered_at' => '2026-01-01',
        ]);
        StudentAgeGroupHistory::create([
            'student_id' => $student->id,
            'age_group_id' => $this->ku12->id,
            'start_date' => '2026-01-01',
        ]);

        // Pay Jan & Mar 2026 while Feb is untouched
        $this->post("/spp/students/{$student->id}/payments", [
            'payment_date' => '2026-03-05',
            'total_amount' => 500000,
            'allocations' => [
                ['year' => 2026, 'month' => 1, 'amount' => 250000],
                ['year' => 2026, 'month' => 3, 'amount' => 250000],
            ],
        ])->assertRedirect();

        $janBill = SppBill::where('student_id', $student->id)->where('year', 2026)->where('month', 1)->firstOrFail();
        $marBill = SppBill::where('student_id', $student->id)->where('year', 2026)->where('month', 3)->firstOrFail();
        $this->assertSame('Lunas', $janBill->statusLabel());
        $this->assertSame('Lunas', $marBill->statusLabel());

        // Two partial payments for April 2026
        $this->post("/spp/students/{$student->id}/payments", [
            'payment_date' => '2026-04-02',
            'total_amount' => 100000,
            'allocations' => [
                ['year' => 2026, 'month' => 4, 'amount' => 100000],
            ],
        ])->assertRedirect();

        $aprBill = SppBill::where('student_id', $student->id)->where('year', 2026)->where('month', 4)->firstOrFail();
        $this->assertSame('Sebagian', $aprBill->statusLabel());

        $this->post("/spp/students/{$student->id}/payments", [
            'payment_date' => '2026-04-15',
            'total_amount' => 150000,
            'allocations' => [
                ['year' => 2026, 'month' => 4, 'amount' => 150000],
            ],
        ])->assertRedirect();

        $this->assertSame('Lunas', $aprBill->fresh()->statusLabel());
        $this->assertSame(2, $aprBill->allocations()->count());

        // Change default fee to 300,000; existing bills remain 250,000 while new cross-year bills use 300,000
        $this->post('/spp/settings', ['default_monthly_fee' => 300000])->assertRedirect();
        $this->assertSame(250000, $aprBill->fresh()->amount);

        // Cross-year payment Dec 2026 - Feb 2027
        $this->post("/spp/students/{$student->id}/payments", [
            'payment_date' => '2026-12-01',
            'total_amount' => 900000,
            'allocations' => [
                ['year' => 2026, 'month' => 12, 'amount' => 300000],
                ['year' => 2027, 'month' => 1, 'amount' => 300000],
                ['year' => 2027, 'month' => 2, 'amount' => 300000],
            ],
        ])->assertRedirect();

        $feb2027 = SppBill::where('student_id', $student->id)->where('year', 2027)->where('month', 2)->firstOrFail();
        $this->assertSame(300000, $feb2027->amount);
        $this->assertSame('Lunas', $feb2027->statusLabel());
    }
}

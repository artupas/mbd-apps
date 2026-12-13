<?php

use App\Http\Controllers\AgeGroupController;
use App\Http\Controllers\AttendanceController;
use App\Http\Controllers\AttendanceReportController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CoachController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\PublicScheduleController;
use App\Http\Controllers\ScheduleController;
use App\Http\Controllers\SppController;
use App\Http\Controllers\StudentController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return auth()->check()
        ? redirect()->route('dashboard')
        : redirect()->route('public.schedule');
});

Route::get('/jadwal', [PublicScheduleController::class, 'index'])->name('public.schedule');

Route::middleware('guest')->group(function () {
    Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
    Route::post('/login', [AuthController::class, 'login'])->name('login.attempt');
});

Route::middleware('auth')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout'])->name('logout');
    Route::get('/dashboard', DashboardController::class)->name('dashboard');

    // Siswa (admin & pelatih untuk lihat, admin saja untuk tambah/ubah/pindah)
    Route::get('/students', [StudentController::class, 'index'])->name('students.index');
    Route::middleware('role:admin')->group(function () {
        Route::get('/students/create', [StudentController::class, 'create'])->name('students.create');
        Route::post('/students', [StudentController::class, 'store'])->name('students.store');
        Route::put('/students/{student}', [StudentController::class, 'update'])->name('students.update');
        Route::post('/students/{student}/transfer', [StudentController::class, 'transfer'])->name('students.transfer');
    });
    Route::get('/students/{student}', [StudentController::class, 'show'])->name('students.show');

    // Jadwal latihan
    Route::get('/schedules', [ScheduleController::class, 'index'])->name('schedules.index');
    Route::put('/schedules/sessions/{session}', [ScheduleController::class, 'updateSession'])->name('schedules.sessions.update');
    Route::middleware('role:admin')->group(function () {
        Route::post('/schedules/routine', [ScheduleController::class, 'storeSchedule'])->name('schedules.routine.store');
        Route::put('/schedules/routine/{schedule}', [ScheduleController::class, 'updateSchedule'])->name('schedules.routine.update');
        Route::post('/schedules/sessions', [ScheduleController::class, 'storeSession'])->name('schedules.sessions.store');
    });

    Route::get('/rekap-absensi', AttendanceReportController::class)->name('attendance.report');

    // Absensi harian
    Route::get('/attendance', [AttendanceController::class, 'index'])->name('attendance.index');
    Route::post('/attendance', [AttendanceController::class, 'store'])->name('attendance.store');

    // Master KU, Pelatih, dan SPP (khusus Admin)
    Route::middleware('role:admin')->group(function () {
        Route::get('/age-groups', [AgeGroupController::class, 'index'])->name('age-groups.index');
        Route::post('/age-groups', [AgeGroupController::class, 'store'])->name('age-groups.store');
        Route::put('/age-groups/{ageGroup}', [AgeGroupController::class, 'update'])->name('age-groups.update');
        Route::patch('/age-groups/{ageGroup}/toggle', [AgeGroupController::class, 'toggle'])->name('age-groups.toggle');

        Route::get('/coaches', [CoachController::class, 'index'])->name('coaches.index');
        Route::post('/coaches', [CoachController::class, 'store'])->name('coaches.store');
        Route::put('/coaches/{coach}', [CoachController::class, 'update'])->name('coaches.update');
        Route::patch('/coaches/{coach}/toggle', [CoachController::class, 'toggle'])->name('coaches.toggle');

        Route::get('/bayar-spp', [SppController::class, 'chooseStudent'])->name('checkout.index');
        Route::get('/bayar-spp/{student}', [SppController::class, 'show'])->name('checkout.show');
        Route::post('/bayar-spp/{student}', [SppController::class, 'storePayment'])->name('checkout.store');
        Route::get('/bayar-spp/bukti/{payment}', [SppController::class, 'receipt'])->name('checkout.receipt');

        Route::get('/spp', [SppController::class, 'index'])->name('spp.index');
        Route::post('/spp/settings', [SppController::class, 'updateDefaultFee'])->name('spp.settings.update');
        Route::get('/spp/students/{student}', [SppController::class, 'show'])->name('spp.students.show');
        Route::post('/spp/students/{student}/bills', [SppController::class, 'upsertBill'])->name('spp.students.bills.upsert');
        Route::post('/spp/students/{student}/payments', [SppController::class, 'storePayment'])->name('spp.students.payments.store');
    });
});

<?php

namespace App\Http\Controllers;

use App\Models\AgeGroup;
use App\Models\SppBill;
use App\Models\SppPayment;
use App\Models\SppPaymentAllocation;
use App\Models\SppSetting;
use App\Models\Student;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class SppController extends Controller
{
    public function chooseStudent(): Response
    {
        $students = Student::with(['currentMembership.ageGroup', 'sppBills.allocations'])
            ->orderBy('full_name')->get()->map(function (Student $student): array {
                $outstanding = $student->sppBills->filter(fn (SppBill $bill): bool => $bill->year * 100 + $bill->month <= (int) now()->format('Ym'));

                return [
                    ...$student->only(['id', 'full_name', 'nickname', 'parent_name']),
                    'group' => $student->currentMembership?->ageGroup?->name ?? '-',
                    'balance' => $outstanding->sum(fn (SppBill $bill): int => $bill->remainingAmount()),
                ];
            });

        return Inertia::render('Spp/ChooseStudent', ['students' => $students]);
    }

    public function receipt(SppPayment $payment): Response
    {
        $payment->load(['student.currentMembership.ageGroup', 'allocations.bill']);

        return Inertia::render('Spp/Receipt', [
            'payment' => [
                ...$payment->only(['id', 'total_amount', 'method', 'notes']),
                'date' => $payment->payment_date->toDateString(),
                'student_id' => $payment->student_id,
                'student' => $payment->student->full_name,
                'phone' => $payment->student->parent_phone,
                'group' => $payment->student->currentMembership?->ageGroup?->name,
                'allocations' => $payment->allocations->map(fn (SppPaymentAllocation $allocation): array => [
                    'year' => $allocation->bill->year,
                    'month' => $allocation->bill->month,
                    'amount' => $allocation->amount,
                ]),
            ],
        ]);
    }

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $kuFilter = $request->integer('age_group_id') ?: null;
        $year = $request->integer('year') ?: (int) now()->year;
        $month = $request->integer('month') ?: (int) now()->month;

        $defaultFee = SppSetting::currentFee();

        $students = Student::query()
            ->with([
                'currentMembership.ageGroup',
                'sppBills' => fn ($q) => $q->where('year', $year)->where('month', $month)->with('allocations'),
            ])
            ->when($kuFilter !== null, function ($q) use ($kuFilter) {
                $q->whereHas('currentMembership', fn ($m) => $m->where('age_group_id', $kuFilter));
            })
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('full_name', 'like', "%{$search}%")
                        ->orWhere('nickname', 'like', "%{$search}%");
                });
            })
            ->orderBy('full_name')
            ->get()
            ->map(function (Student $student) use ($defaultFee) {
                $bill = $student->sppBills->first();
                $billAmount = $bill ? $bill->amount : $defaultFee;
                $paidAmount = $bill ? $bill->paidAmount() : 0;
                $status = $bill ? $bill->statusLabel() : 'Belum Bayar';

                return [
                    'id' => $student->id,
                    'full_name' => $student->full_name,
                    'nickname' => $student->nickname,
                    'age_group_name' => $student->currentMembership?->ageGroup?->name ?? '-',
                    'bill_amount' => $billAmount,
                    'paid_amount' => $paidAmount,
                    'remaining_amount' => max(0, $billAmount - $paidAmount),
                    'status' => $status,
                ];
            });

        $ageGroups = AgeGroup::query()
            ->where('is_active', true)
            ->orderBy('min_age')
            ->get(['id', 'name']);

        return Inertia::render('Spp/Index', [
            'defaultMonthlyFee' => $defaultFee,
            'students' => $students,
            'ageGroups' => $ageGroups,
            'filters' => [
                'search' => $search,
                'age_group_id' => $kuFilter,
                'year' => $year,
                'month' => $month,
            ],
        ]);
    }

    public function updateDefaultFee(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'default_monthly_fee' => ['required', 'integer', 'min:1000'],
        ]);

        SppSetting::create([
            'default_monthly_fee' => $validated['default_monthly_fee'],
            'updated_by' => $request->user()->id,
        ]);

        return back()->with('success', 'Tarif SPP default berhasil diperbarui untuk tagihan berikutnya.');
    }

    public function show(Request $request, Student $student): Response
    {
        $checkout = $request->routeIs('checkout.show');
        $student->load(['currentMembership.ageGroup', 'sppBills.allocations']);
        $defaultFee = SppSetting::currentFee();

        $bills = $student->sppBills
            ->map(fn (SppBill $bill) => [
                'id' => $bill->id,
                'year' => $bill->year,
                'month' => $bill->month,
                'amount' => $bill->amount,
                'paid_amount' => $bill->paidAmount(),
                'remaining_amount' => $bill->remainingAmount(),
                'status' => $bill->statusLabel(),
                'notes' => $bill->notes,
            ])
            ->values();

        return Inertia::render($checkout ? 'Spp/Checkout' : 'Spp/Show', [
            'student' => [
                'id' => $student->id,
                'full_name' => $student->full_name,
                'nickname' => $student->nickname,
                'parent_name' => $student->parent_name,
                'parent_phone' => $student->parent_phone,
                'current_age_group_name' => $student->currentMembership?->ageGroup?->name ?? '-',
            ],
            'defaultMonthlyFee' => $defaultFee,
            'bills' => $bills,
            'defaultPaymentDate' => now()->toDateString(),
        ]);
    }

    public function upsertBill(Request $request, Student $student): RedirectResponse
    {
        $validated = $request->validate([
            'year' => ['required', 'integer', 'between:2020,2100'],
            'month' => ['required', 'integer', 'between:1,12'],
            'amount' => ['required', 'integer', 'min:0'],
            'notes' => ['nullable', 'string', 'max:255'],
        ]);

        $bill = SppBill::query()
            ->where('student_id', $student->id)
            ->where('year', $validated['year'])
            ->where('month', $validated['month'])
            ->first();

        if ($bill) {
            $alreadyPaid = $bill->paidAmount();
            if ($validated['amount'] < $alreadyPaid) {
                throw ValidationException::withMessages([
                    'amount' => 'Nominal tagihan tidak boleh lebih kecil dari jumlah yang sudah terbayar (Rp '.number_format($alreadyPaid, 0, ',', '.').').',
                ]);
            }
            $bill->update([
                'amount' => $validated['amount'],
                'notes' => $validated['notes'] ?? null,
            ]);
        } else {
            SppBill::create([
                'student_id' => $student->id,
                'year' => $validated['year'],
                'month' => $validated['month'],
                'amount' => $validated['amount'],
                'notes' => $validated['notes'] ?? null,
            ]);
        }

        return back()->with('success', 'Nominal tagihan siswa berhasil disesuaikan.');
    }

    public function storePayment(Request $request, Student $student): RedirectResponse
    {
        $validated = $request->validate([
            'method' => [$request->routeIs('checkout.store') ? 'required' : 'nullable', 'string', 'in:Tunai,Transfer'],
            'payment_date' => ['required', 'date'],
            'total_amount' => ['required', 'integer', 'min:1'],
            'notes' => ['nullable', 'string', 'max:255'],
            'allocations' => ['required', 'array', 'min:1'],
            'allocations.*.year' => ['required', 'integer', 'between:2020,2100'],
            'allocations.*.month' => ['required', 'integer', 'between:1,12'],
            'allocations.*.amount' => ['required', 'integer', 'min:0'],
        ], [
            'total_amount.min' => 'Total pembayaran wajib lebih dari nol.',
            'allocations.required' => 'Pilih minimal satu bulan tagihan.',
        ]);

        $allocations = collect($validated['allocations'])
            ->filter(fn ($item) => (int) $item['amount'] > 0)
            ->values();

        if ($allocations->isEmpty()) {
            throw ValidationException::withMessages([
                'allocations' => 'Minimal satu bulan harus memiliki alokasi lebih dari nol.',
            ]);
        }

        $sumAllocations = (int) $allocations->sum('amount');
        $totalAmount = (int) $validated['total_amount'];

        if ($sumAllocations !== $totalAmount) {
            throw ValidationException::withMessages([
                'allocations' => 'Jumlah alokasi ('.number_format($sumAllocations, 0, ',', '.').') harus sama dengan total pembayaran ('.number_format($totalAmount, 0, ',', '.').').',
            ]);
        }

        // Prevent duplicate year-month entries in the same submission
        $uniqueKeys = $allocations->map(fn ($item) => $item['year'].'-'.$item['month'])->unique();
        if ($uniqueKeys->count() !== $allocations->count()) {
            throw ValidationException::withMessages([
                'allocations' => 'Terdapat bulan dan tahun duplikat pada daftar alokasi.',
            ]);
        }

        $defaultFee = SppSetting::currentFee();

        $payment = DB::transaction(function () use ($student, $validated, $allocations, $totalAmount, $defaultFee, $request): SppPayment {
            $payment = SppPayment::create([
                'student_id' => $student->id,
                'payment_date' => $validated['payment_date'],
                'total_amount' => $totalAmount,
                'notes' => $validated['notes'] ?? null,
                'method' => $validated['method'] ?? null,
                'recorded_by' => $request->user()->id,
            ]);

            foreach ($allocations as $item) {
                $bill = SppBill::query()
                    ->where('student_id', $student->id)
                    ->where('year', $item['year'])
                    ->where('month', $item['month'])
                    ->lockForUpdate()
                    ->first();

                if (! $bill) {
                    $bill = SppBill::create([
                        'student_id' => $student->id,
                        'year' => $item['year'],
                        'month' => $item['month'],
                        'amount' => $defaultFee,
                    ]);
                }

                $remaining = $bill->remainingAmount();
                $allocAmount = (int) $item['amount'];

                if ($allocAmount > $remaining) {
                    throw ValidationException::withMessages([
                        'allocations' => "Alokasi untuk {$item['month']}/{$item['year']} melebihi sisa tagihan (sisa Rp ".number_format($remaining, 0, ',', '.').').',
                    ]);
                }

                SppPaymentAllocation::create([
                    'spp_payment_id' => $payment->id,
                    'spp_bill_id' => $bill->id,
                    'amount' => $allocAmount,
                ]);
            }

            return $payment;
        });

        if ($request->routeIs('checkout.store')) {
            return to_route('checkout.receipt', $payment);
        }

        return back()->with('success', 'Pembayaran SPP dan alokasi berhasil disimpan.');
    }
}

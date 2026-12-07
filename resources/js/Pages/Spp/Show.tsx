import React, { useMemo, useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { Plus, Trash2 } from 'lucide-react';
import AppLayout from '@/layouts/AppLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDateId, formatRupiah, monthNameId } from '@/lib/utils';

interface BillRow {
    id: number;
    year: number;
    month: number;
    amount: number;
    paid_amount: number;
    remaining_amount: number;
    status: 'Belum Bayar' | 'Sebagian' | 'Lunas';
    notes: string | null;
}

interface PaymentRow {
    id: number;
    payment_date: string;
    total_amount: number;
    notes: string | null;
    allocations: {
        id: number;
        year: number;
        month: number;
        amount: number;
    }[];
}

interface SppShowProps {
    student: {
        id: number;
        full_name: string;
        nickname: string;
        parent_name: string;
        parent_phone: string;
        current_age_group_name: string;
    };
    defaultMonthlyFee: number;
    bills: BillRow[];
    payments: PaymentRow[];
    defaultPaymentDate: string;
}

interface AllocationDraft {
    key: string;
    year: number;
    month: number;
    amount: number;
}

export default function SppShow({
    student,
    defaultMonthlyFee,
    bills,
    payments,
    defaultPaymentDate,
}: SppShowProps) {
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth() + 1;

    const [paymentDate, setPaymentDate] = useState(defaultPaymentDate);
    const [totalAmount, setTotalAmount] = useState<string>(String(defaultMonthlyFee));
    const [paymentNotes, setPaymentNotes] = useState('');
    const [pickYear, setPickYear] = useState<number>(currentYear);
    const [pickMonth, setPickMonth] = useState<number>(currentMonth);
    const [allocations, setAllocations] = useState<AllocationDraft[]>([
        {
            key: `${currentYear}-${currentMonth}`,
            year: currentYear,
            month: currentMonth,
            amount: defaultMonthlyFee,
        },
    ]);
    const [submitting, setSubmitting] = useState(false);
    const [formErrors, setFormErrors] = useState<Record<string, string>>({});

    // Customize bill modal
    const [billDialogOpen, setBillDialogOpen] = useState(false);
    const billForm = useForm({
        year: String(currentYear),
        month: String(currentMonth),
        amount: String(defaultMonthlyFee),
        notes: '',
    });

    const billLookup = useMemo(() => {
        const map = new Map<string, BillRow>();
        bills.forEach((b) => map.set(`${b.year}-${b.month}`, b));
        return map;
    }, [bills]);

    const getBillInfo = (y: number, m: number) => {
        const existing = billLookup.get(`${y}-${m}`);
        if (existing) {
            return {
                billAmount: existing.amount,
                paidAmount: existing.paid_amount,
                remainingAmount: existing.remaining_amount,
                status: existing.status,
            };
        }
        return {
            billAmount: defaultMonthlyFee,
            paidAmount: 0,
            remainingAmount: defaultMonthlyFee,
            status: 'Belum Bayar' as const,
        };
    };

    const autoDistribute = (items: AllocationDraft[], totalNum: number): AllocationDraft[] => {
        let remainingTotal = Math.max(0, totalNum);
        return items.map((item) => {
            const info = getBillInfo(item.year, item.month);
            const alloc = Math.min(remainingTotal, info.remainingAmount);
            remainingTotal -= alloc;
            return { ...item, amount: alloc };
        });
    };

    const handleTotalChange = (val: string) => {
        setTotalAmount(val);
        const numeric = Math.max(0, parseInt(val || '0', 10) || 0);
        setAllocations((prev) => autoDistribute(prev, numeric));
    };

    const addSingleMonth = (y: number, m: number) => {
        const key = `${y}-${m}`;
        if (allocations.some((a) => a.key === key)) return;
        const next = [...allocations, { key, year: y, month: m, amount: 0 }];
        const numeric = Math.max(0, parseInt(totalAmount || '0', 10) || 0);
        setAllocations(autoDistribute(next, numeric));
    };

    const selectThreeConsecutiveMonths = () => {
        const next: AllocationDraft[] = [];
        let y = pickYear;
        let m = pickMonth;
        for (let i = 0; i < 3; i += 1) {
            next.push({
                key: `${y}-${m}`,
                year: y,
                month: m,
                amount: 0,
            });
            m += 1;
            if (m > 12) {
                m = 1;
                y += 1;
            }
        }
        const suggestedTotal = next.reduce((sum, item) => sum + getBillInfo(item.year, item.month).remainingAmount, 0);
        setTotalAmount(String(suggestedTotal));
        setAllocations(autoDistribute(next, suggestedTotal));
    };

    const removeAllocation = (key: string) => {
        setAllocations((prev) => prev.filter((a) => a.key !== key));
    };

    const updateAllocationAmount = (key: string, value: string) => {
        const num = Math.max(0, parseInt(value || '0', 10) || 0);
        setAllocations((prev) => prev.map((a) => (a.key === key ? { ...a, amount: num } : a)));
    };

    const totalNum = Math.max(0, parseInt(totalAmount || '0', 10) || 0);
    const allocatedSum = allocations.reduce((sum, a) => sum + a.amount, 0);
    const allocationMismatch = totalNum !== allocatedSum;

    const submitPayment = (e: React.FormEvent) => {
        e.preventDefault();
        setFormErrors({});
        setSubmitting(true);

        router.post(
            `/spp/students/${student.id}/payments`,
            {
                payment_date: paymentDate,
                total_amount: totalNum,
                notes: paymentNotes || null,
                allocations: allocations.map((a) => ({
                    year: a.year,
                    month: a.month,
                    amount: a.amount,
                })),
            },
            {
                preserveScroll: true,
                onError: (errs) => setFormErrors(errs),
                onSuccess: () => {
                    setPaymentNotes('');
                    setFormErrors({});
                },
                onFinish: () => setSubmitting(false),
            },
        );
    };

    const openCustomizeBill = (y = currentYear, m = currentMonth, amount = defaultMonthlyFee, notes = '') => {
        billForm.clearErrors();
        billForm.setData({
            year: String(y),
            month: String(m),
            amount: String(amount),
            notes,
        });
        setBillDialogOpen(true);
    };

    const submitBillCustomization = (e: React.FormEvent) => {
        e.preventDefault();
        billForm.post(`/spp/students/${student.id}/bills`, {
            preserveScroll: true,
            onSuccess: () => setBillDialogOpen(false),
        });
    };

    const statusBadge = (status: BillRow['status']) => {
        if (status === 'Lunas') return <Badge variant="success">Lunas</Badge>;
        if (status === 'Sebagian') return <Badge variant="warning">Sebagian</Badge>;
        return <Badge variant="danger">Belum Bayar</Badge>;
    };

    return (
        <AppLayout
            title={`SPP: ${student.full_name}`}
            subtitle={`Panggilan: ${student.nickname} | KU Aktif: ${student.current_age_group_name} | Wali: ${student.parent_name} (${student.parent_phone})`}
            actions={
                <>
                    <Button asChild variant="outline">
                        <Link href="/spp">Daftar SPP</Link>
                    </Button>
                    <Button asChild variant="outline">
                        <Link href={`/students/${student.id}`}>Profil Siswa</Link>
                    </Button>
                    <Button type="button" variant="outline" onClick={() => openCustomizeBill()}>
                        Sesuaikan Tagihan Bulan
                    </Button>
                </>
            }
        >
            <Head title={`SPP ${student.full_name}`} />

            <div className="space-y-6">
                {/* Payment Form */}
                <Card>
                    <CardHeader>
                        <CardTitle>Catat Pembayaran SPP</CardTitle>
                        <CardDescription>
                            Pilih satu atau beberapa bulan (termasuk lintas tahun atau bulan tidak berurutan), periksa alokasi, lalu simpan.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={submitPayment} className="space-y-5">
                            <div className="grid gap-4 sm:grid-cols-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor="pay-date">Tanggal Pembayaran</Label>
                                    <Input
                                        id="pay-date"
                                        type="date"
                                        value={paymentDate}
                                        onChange={(e) => setPaymentDate(e.target.value)}
                                        required
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="pay-total">Total Pembayaran (Rp)</Label>
                                    <Input
                                        id="pay-total"
                                        type="number"
                                        min={1}
                                        value={totalAmount}
                                        onChange={(e) => handleTotalChange(e.target.value)}
                                        required
                                    />
                                    {formErrors.total_amount && (
                                        <p className="text-xs font-medium text-red-700">{formErrors.total_amount}</p>
                                    )}
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="pay-notes">Catatan (opsional)</Label>
                                    <Input
                                        id="pay-notes"
                                        value={paymentNotes}
                                        onChange={(e) => setPaymentNotes(e.target.value)}
                                        placeholder="Contoh: Transfer BCA"
                                    />
                                </div>
                            </div>

                            {/* Month Selector Controls */}
                            <div className="rounded-md border border-slate-200 bg-slate-50 p-4 space-y-3">
                                <p className="text-sm font-semibold text-[#14213D]">Pilih Bulan & Tahun Tagihan</p>
                                <div className="flex flex-wrap items-end gap-3">
                                    <div className="space-y-1">
                                        <Label htmlFor="pick-month">Bulan</Label>
                                        <select
                                            id="pick-month"
                                            value={pickMonth}
                                            onChange={(e) => setPickMonth(Number(e.target.value))}
                                            className="min-h-[40px] rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                                        >
                                            {Array.from({ length: 12 }, (_, idx) => idx + 1).map((m) => (
                                                <option key={m} value={m}>
                                                    {monthNameId(m)}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="w-28 space-y-1">
                                        <Label htmlFor="pick-year">Tahun</Label>
                                        <Input
                                            id="pick-year"
                                            type="number"
                                            min={2020}
                                            max={2100}
                                            value={pickYear}
                                            onChange={(e) => setPickYear(Number(e.target.value))}
                                        />
                                    </div>
                                    <Button type="button" variant="outline" onClick={() => addSingleMonth(pickYear, pickMonth)}>
                                        <Plus className="h-4 w-4" aria-hidden="true" />
                                        <span>Tambah Bulan</span>
                                    </Button>
                                    <Button type="button" variant="secondary" onClick={selectThreeConsecutiveMonths}>
                                        Pilih 3 Bulan Berurutan
                                    </Button>
                                </div>
                            </div>

                            {/* Allocations Table */}
                            <div className="space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="text-sm font-semibold text-[#14213D]">Rincian Alokasi Per Bulan</p>
                                    <p className="text-sm tabular-nums">
                                        Jumlah Alokasi:{' '}
                                        <strong className={allocationMismatch ? 'text-red-700' : 'text-emerald-800'}>
                                            {formatRupiah(allocatedSum)}
                                        </strong>{' '}
                                        / {formatRupiah(totalNum)}
                                    </p>
                                </div>

                                {formErrors.allocations && (
                                    <p className="text-xs font-medium text-red-700">{formErrors.allocations}</p>
                                )}

                                {allocations.length === 0 ? (
                                    <div className="rounded-md border border-dashed border-slate-300 p-4 text-center text-sm text-slate-600">
                                        Belum ada bulan dipilih. Gunakan tombol Tambah Bulan atau Pilih 3 Bulan Berurutan di atas.
                                    </div>
                                ) : (
                                    <div className="divide-y divide-slate-200 rounded-md border border-slate-200">
                                        {allocations.map((item) => {
                                            const info = getBillInfo(item.year, item.month);
                                            return (
                                                <div
                                                    key={item.key}
                                                    className="flex flex-col justify-between gap-3 p-3 sm:flex-row sm:items-center"
                                                >
                                                    <div>
                                                        <p className="font-semibold text-[#14213D]">
                                                            {monthNameId(item.month)} {item.year}
                                                        </p>
                                                        <p className="text-xs text-slate-600 tabular-nums">
                                                            Tagihan: {formatRupiah(info.billAmount)} | Sisa:{' '}
                                                            {formatRupiah(info.remainingAmount)} ({info.status})
                                                        </p>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <Input
                                                            type="number"
                                                            min={0}
                                                            max={info.remainingAmount}
                                                            value={item.amount}
                                                            onChange={(e) => updateAllocationAmount(item.key, e.target.value)}
                                                            aria-label={`Alokasi ${monthNameId(item.month)} ${item.year}`}
                                                            className="w-40 tabular-nums"
                                                        />
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="icon"
                                                            aria-label={`Hapus ${monthNameId(item.month)} ${item.year}`}
                                                            onClick={() => removeAllocation(item.key)}
                                                        >
                                                            <Trash2 className="h-4 w-4 text-slate-500" aria-hidden="true" />
                                                        </Button>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            <div className="flex justify-end">
                                <Button
                                    type="submit"
                                    variant="accent"
                                    disabled={submitting || allocations.length === 0 || totalNum <= 0 || allocationMismatch}
                                >
                                    {submitting ? 'Menyimpan...' : 'Simpan Pembayaran SPP'}
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>

                {/* Bills Status */}
                <Card>
                    <CardHeader>
                        <CardTitle>Daftar Tagihan Tercatat</CardTitle>
                        <CardDescription>
                            Status Belum Bayar, Sebagian, dan Lunas dihitung otomatis dari total alokasi transaksi.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="p-0">
                        {bills.length === 0 ? (
                            <div className="p-6 text-center text-sm text-slate-600">
                                Belum ada tagihan tercatat untuk siswa ini.
                            </div>
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Periode</TableHead>
                                        <TableHead>Nominal Tagihan</TableHead>
                                        <TableHead>Terbayar</TableHead>
                                        <TableHead>Sisa</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right">Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {bills.map((bill) => (
                                        <TableRow key={bill.id}>
                                            <TableCell className="font-semibold">
                                                {monthNameId(bill.month)} {bill.year}
                                            </TableCell>
                                            <TableCell className="tabular-nums">{formatRupiah(bill.amount)}</TableCell>
                                            <TableCell className="tabular-nums">{formatRupiah(bill.paid_amount)}</TableCell>
                                            <TableCell className="tabular-nums font-medium">
                                                {formatRupiah(bill.remaining_amount)}
                                            </TableCell>
                                            <TableCell>{statusBadge(bill.status)}</TableCell>
                                            <TableCell className="text-right">
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() =>
                                                        openCustomizeBill(bill.year, bill.month, bill.amount, bill.notes ?? '')
                                                    }
                                                >
                                                    Sesuaikan Nominal
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        )}
                    </CardContent>
                </Card>

                {/* Payment Transactions History */}
                <Card>
                    <CardHeader>
                        <CardTitle>Riwayat Transaksi Pembayaran</CardTitle>
                        <CardDescription>
                            Riwayat pembayaran tetap melekat pada siswa meskipun siswa berpindah kelompok umur.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="p-0">
                        {payments.length === 0 ? (
                            <div className="p-6 text-center text-sm text-slate-600">
                                Belum ada transaksi pembayaran.
                            </div>
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Tanggal Bayar</TableHead>
                                        <TableHead>Total</TableHead>
                                        <TableHead>Rincian Alokasi</TableHead>
                                        <TableHead>Catatan</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {payments.map((p) => (
                                        <TableRow key={p.id}>
                                            <TableCell className="font-medium tabular-nums">
                                                {formatDateId(p.payment_date)}
                                            </TableCell>
                                            <TableCell className="font-semibold tabular-nums">
                                                {formatRupiah(p.total_amount)}
                                            </TableCell>
                                            <TableCell>
                                                <ul className="space-y-1 text-xs">
                                                    {p.allocations.map((a) => (
                                                        <li key={a.id} className="tabular-nums">
                                                            {monthNameId(a.month)} {a.year}:{' '}
                                                            <strong>{formatRupiah(a.amount)}</strong>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </TableCell>
                                            <TableCell>{p.notes ?? '-'}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Customize Bill Dialog */}
            <Dialog open={billDialogOpen} onOpenChange={setBillDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Sesuaikan Nominal Tagihan Siswa</DialogTitle>
                        <DialogDescription>
                            Penyesuaian ini hanya berlaku untuk siswa dan bulan terpilih tanpa mengubah tarif default.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={submitBillCustomization} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="bill-month">Bulan</Label>
                                <select
                                    id="bill-month"
                                    value={billForm.data.month}
                                    onChange={(e) => billForm.setData('month', e.target.value)}
                                    className="min-h-[40px] w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                                >
                                    {Array.from({ length: 12 }, (_, idx) => idx + 1).map((m) => (
                                        <option key={m} value={m}>
                                            {monthNameId(m)}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="bill-year">Tahun</Label>
                                <Input
                                    id="bill-year"
                                    type="number"
                                    min={2020}
                                    max={2100}
                                    value={billForm.data.year}
                                    onChange={(e) => billForm.setData('year', e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="bill-amount">Nominal Tagihan (Rp)</Label>
                            <Input
                                id="bill-amount"
                                type="number"
                                min={0}
                                value={billForm.data.amount}
                                onChange={(e) => billForm.setData('amount', e.target.value)}
                                required
                            />
                            {billForm.errors.amount && (
                                <p className="text-xs font-medium text-red-700">{billForm.errors.amount}</p>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="bill-notes">Catatan (opsional)</Label>
                            <Input
                                id="bill-notes"
                                value={billForm.data.notes}
                                onChange={(e) => billForm.setData('notes', e.target.value)}
                                placeholder="Contoh: Diskon saudara kandung"
                            />
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <Button type="button" variant="outline" onClick={() => setBillDialogOpen(false)}>
                                Batal
                            </Button>
                            <Button type="submit" variant="accent" disabled={billForm.processing}>
                                Simpan Tagihan
                            </Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}

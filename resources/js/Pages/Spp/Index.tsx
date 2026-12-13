import React, { useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { Search } from 'lucide-react';
import AppLayout from '@/layouts/AppLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DataTable } from '@/components/ui/data-table';
import { TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatRupiah, monthNameId } from '@/lib/utils';
import { AgeGroupOption } from '@/types';

interface StudentSppRow {
    id: number;
    full_name: string;
    nickname: string;
    age_group_name: string;
    bill_amount: number;
    paid_amount: number;
    remaining_amount: number;
    status: 'Belum Bayar' | 'Sebagian' | 'Lunas';
}

interface SppIndexProps {
    defaultMonthlyFee: number;
    students: StudentSppRow[];
    ageGroups: AgeGroupOption[];
    filters: {
        search: string;
        age_group_id: number | null;
        year: number;
        month: number;
    };
}

export default function SppIndex({ defaultMonthlyFee, students, ageGroups, filters }: SppIndexProps) {
    const [search, setSearch] = useState(filters.search);
    const [kuId, setKuId] = useState(filters.age_group_id ? String(filters.age_group_id) : '');
    const [month, setMonth] = useState(String(filters.month));
    const [year, setYear] = useState(String(filters.year));

    const feeForm = useForm({
        default_monthly_fee: String(defaultMonthlyFee),
    });

    const applyFilter = (next: { search?: string; ku?: string; month?: string; year?: string }) => {
        router.get(
            '/spp',
            {
                search: (next.search ?? search) || undefined,
                age_group_id: (next.ku ?? kuId) || undefined,
                month: next.month ?? month,
                year: next.year ?? year,
            },
            { preserveState: true, replace: true },
        );
    };

    const submitDefaultFee = (e: React.FormEvent) => {
        e.preventDefault();
        feeForm.post('/spp/settings', { preserveScroll: true });
    };

    const statusBadge = (status: StudentSppRow['status']) => {
        if (status === 'Lunas') return <Badge variant="success">Lunas</Badge>;
        if (status === 'Sebagian') return <Badge variant="warning">Sebagian</Badge>;
        return <Badge variant="danger">Belum Bayar</Badge>;
    };

    return (
        <AppLayout
            title="Pembayaran SPP"
            subtitle="Kelola tarif SPP default, cek status tagihan bulanan, dan catat pembayaran siswa."
        >
            <Head title="Pembayaran SPP" />

            <div className="space-y-6">
                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle>Tarif SPP Default Bulanan</CardTitle>
                        <CardDescription>
                            Perubahan tarif default hanya berlaku untuk tagihan baru berikutnya; tagihan yang sudah tercatat tetap menyimpan nominalnya sendiri.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={submitDefaultFee} className="flex flex-col gap-3 sm:flex-row sm:items-end">
                            <div className="w-full max-w-xs space-y-1.5">
                                <Label htmlFor="default-fee">Tarif Default (Rp)</Label>
                                <Input
                                    id="default-fee"
                                    type="number"
                                    min={1000}
                                    step={1000}
                                    value={feeForm.data.default_monthly_fee}
                                    onChange={(e) => feeForm.setData('default_monthly_fee', e.target.value)}
                                    required
                                />
                                {feeForm.errors.default_monthly_fee && (
                                    <p className="text-xs font-medium text-red-700">
                                        {feeForm.errors.default_monthly_fee}
                                    </p>
                                )}
                            </div>
                            <Button type="submit" variant="default" disabled={feeForm.processing}>
                                {feeForm.processing ? 'Menyimpan...' : 'Simpan Tarif Default'}
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="p-4">
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                applyFilter({});
                            }}
                            className="grid gap-3 sm:grid-cols-5"
                        >
                            <div className="relative sm:col-span-2">
                                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                                <Input
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Cari nama siswa..."
                                    aria-label="Cari siswa"
                                    className="pl-9"
                                />
                            </div>
                            <select
                                value={kuId}
                                onChange={(e) => {
                                    setKuId(e.target.value);
                                    applyFilter({ ku: e.target.value });
                                }}
                                aria-label="Filter KU"
                                className="min-h-[40px] rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                            >
                                <option value="">Semua KU</option>
                                {ageGroups.map((ag) => (
                                    <option key={ag.id} value={ag.id}>
                                        {ag.name}
                                    </option>
                                ))}
                            </select>
                            <select
                                value={month}
                                onChange={(e) => {
                                    setMonth(e.target.value);
                                    applyFilter({ month: e.target.value });
                                }}
                                aria-label="Bulan tagihan"
                                className="min-h-[40px] rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                            >
                                {Array.from({ length: 12 }, (_, idx) => idx + 1).map((m) => (
                                    <option key={m} value={m}>
                                        {monthNameId(m)}
                                    </option>
                                ))}
                            </select>
                            <div className="flex gap-2">
                                <Input
                                    type="number"
                                    min={2020}
                                    max={2100}
                                    value={year}
                                    onChange={(e) => setYear(e.target.value)}
                                    aria-label="Tahun tagihan"
                                />
                                <Button type="submit" variant="outline">
                                    Terapkan
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle>
                            Status SPP {monthNameId(filters.month)} {filters.year}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                        {students.length === 0 ? (
                            <div className="p-8 text-center text-sm text-slate-600">
                                Tidak ada siswa yang sesuai dengan filter.
                            </div>
                        ) : (
                            <DataTable
                                label="SPP siswa"
                                rows={students}
                                key={JSON.stringify(filters)}
                                header={
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead scope="col" className="w-14 text-center">No.</TableHead>
                                            <TableHead>Siswa</TableHead>
                                            <TableHead>KU</TableHead>
                                            <TableHead>Tagihan</TableHead>
                                            <TableHead>Terbayar</TableHead>
                                            <TableHead>Sisa</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead className="text-right">Aksi</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                }
                            >
                                {(s, rowNumber) => (
                                    <TableRow key={s.id}>
                                        <TableCell className="text-center tabular-nums text-slate-500">{rowNumber}</TableCell>
                                        <TableCell>
                                            <div className="font-semibold">{s.full_name}</div>
                                            <div className="text-xs text-slate-600">{s.nickname}</div>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="accent">{s.age_group_name}</Badge>
                                        </TableCell>
                                        <TableCell className="tabular-nums">{formatRupiah(s.bill_amount)}</TableCell>
                                        <TableCell className="tabular-nums">{formatRupiah(s.paid_amount)}</TableCell>
                                        <TableCell className="tabular-nums font-medium">
                                            {formatRupiah(s.remaining_amount)}
                                        </TableCell>
                                        <TableCell>{statusBadge(s.status)}</TableCell>
                                        <TableCell className="text-right">
                                            <Button asChild variant="accent" size="sm">
                                                <Link href={`/spp/students/${s.id}`}>Catat / Riwayat</Link>
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                )}
                            </DataTable>
                        )}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}

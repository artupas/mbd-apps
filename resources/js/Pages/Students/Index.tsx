import React, { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { Plus, Search } from 'lucide-react';
import AppLayout from '@/layouts/AppLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { DataTable } from '@/components/ui/data-table';
import { TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDateId } from '@/lib/utils';
import { AgeGroupOption, SharedProps } from '@/types';

interface StudentRow {
    id: number;
    full_name: string;
    nickname: string;
    birth_date: string;
    school_origin: string;
    parent_name: string;
    parent_phone: string;
    current_age_group: { id: number; name: string } | null;
}

interface StudentsIndexProps {
    students: StudentRow[];
    ageGroups: AgeGroupOption[];
    filters: {
        search: string;
        age_group_id: number | null;
    };
}

export default function StudentsIndex({ students, ageGroups, filters }: StudentsIndexProps) {
    const { auth } = usePage<SharedProps>().props;
    const isAdmin = auth.user?.role === 'admin';

    const [search, setSearch] = useState(filters.search);
    const [kuId, setKuId] = useState<string>(filters.age_group_id ? String(filters.age_group_id) : '');

    const applyFilter = (nextSearch: string, nextKu: string) => {
        router.get(
            '/students',
            {
                search: nextSearch || undefined,
                age_group_id: nextKu || undefined,
            },
            { preserveState: true, replace: true },
        );
    };

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        applyFilter(search, kuId);
    };

    return (
        <AppLayout
            title="Data Siswa"
            subtitle="Daftar siswa aktif beserta nama panggilan, kelompok umur, dan kontak orang tua."
            actions={
                isAdmin ? (
                    <Button asChild variant="accent">
                        <Link href="/students/create">
                            <Plus className="h-4 w-4" aria-hidden="true" />
                            <span>Tambah Siswa</span>
                        </Link>
                    </Button>
                ) : undefined
            }
        >
            <Head title="Data Siswa" />

            <div className="space-y-4">
                <Card>
                    <CardContent className="p-4">
                        <form onSubmit={handleSearchSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-center">
                            <div className="relative flex-1">
                                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                                <Input
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Cari nama lengkap atau nama panggilan..."
                                    aria-label="Cari siswa"
                                    className="pl-9"
                                />
                            </div>
                            <select
                                value={kuId}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    setKuId(val);
                                    applyFilter(search, val);
                                }}
                                aria-label="Filter kelompok umur"
                                className="min-h-[44px] rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-primary sm:min-h-[40px] sm:w-48"
                            >
                                <option value="">Semua KU</option>
                                {ageGroups.map((ag) => (
                                    <option key={ag.id} value={ag.id}>
                                        {ag.name}
                                    </option>
                                ))}
                            </select>
                            <Button type="submit" variant="outline">
                                Cari
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="p-0">
                        {students.length === 0 ? (
                            <div className="p-8 text-center text-sm text-slate-600">
                                {filters.search || filters.age_group_id
                                    ? 'Tidak ada siswa yang sesuai dengan pencarian atau filter KU.'
                                    : 'Belum ada data siswa.'}
                            </div>
                        ) : (
                            <DataTable
                                mobileCards
                                label="siswa"
                                rows={students}
                                key={JSON.stringify(filters)}
                                header={
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead scope="col" className="w-14 text-center">No.</TableHead>
                                            <TableHead>Nama Lengkap</TableHead>
                                            <TableHead>Panggilan</TableHead>
                                            <TableHead>KU Aktif</TableHead>
                                            <TableHead>Tanggal Lahir</TableHead>
                                            <TableHead>Orang Tua / Wali</TableHead>
                                            <TableHead className="text-right">Aksi</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                }
                            >
                                {(student, rowNumber) => (
                                    <TableRow key={student.id}>
                                        <TableCell className="text-center tabular-nums text-slate-500">{rowNumber}</TableCell>
                                        <TableCell className="font-semibold">
                                            <Link href={`/students/${student.id}`} className="hover:text-court hover:underline">
                                                {student.full_name}
                                            </Link>
                                        </TableCell>
                                        <TableCell data-label="Panggilan">{student.nickname}</TableCell>
                                        <TableCell data-label="Kelompok umur">
                                            {student.current_age_group ? (
                                                <Badge variant="accent">{student.current_age_group.name}</Badge>
                                            ) : (
                                                <span className="text-slate-500">-</span>
                                            )}
                                        </TableCell>
                                        <TableCell data-label="Tanggal lahir" className="tabular-nums">{formatDateId(student.birth_date)}</TableCell>
                                        <TableCell data-label="Orang tua / wali">
                                            <div className="text-sm">{student.parent_name}</div>
                                            <div className="text-xs text-slate-600 tabular-nums">{student.parent_phone}</div>
                                        </TableCell>
                                        <TableCell data-actions="" className="text-right">
                                            <div className="inline-flex items-center gap-2">
                                                <Button asChild variant="outline" size="sm">
                                                    <Link href={`/students/${student.id}`}>Profil</Link>
                                                </Button>
                                                {isAdmin && (
                                                    <Button asChild variant="outline" size="sm">
                                                        <Link href={`/bayar-spp/${student.id}`}>Bayar SPP</Link>
                                                    </Button>
                                                )}
                                            </div>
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

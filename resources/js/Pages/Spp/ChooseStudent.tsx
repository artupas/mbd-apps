import { ResponsiveSelect } from '@/components/ui/responsive-select';
import { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import AppLayout from '@/layouts/AppLayout';
import { DataTable } from '@/components/ui/data-table';
import { TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatRupiah } from '@/lib/utils';

type Student = {
    id: number;
    full_name: string;
    nickname: string;
    parent_name: string;
    group: string;
    balance: number;
};

export default function ChooseStudent({ students }: { students: Student[] }) {
    const [group, setGroup] = useState('');
    const groups = [...new Set(students.map((student) => student.group))].sort();

    return (
        <AppLayout title="Bayar SPP" subtitle="Langkah 1 dari 3 · Pilih siswa untuk melihat tagihan bulanan.">
            <Head title="Bayar SPP" />
            <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center justify-between gap-2 border-b p-4">
                    <h2 className="font-semibold">Pilih siswa</h2>
                    <ResponsiveSelect
                        label="Kelompok umur"
                        className="w-1/2 max-w-48"
                        value={group}
                        onValueChange={(nextValue) => setGroup(nextValue)}
                        options={[{ value: '', label: 'Semua KU' }, ...groups.map((name) => ({ value: name, label: name }))]}
                    />
                </div>
                <DataTable
                    mobileCards
                    key={group}
                    rows={students.filter((student) => !group || student.group === group)}
                    label="siswa atau wali"
                    searchText={(student) => [student.full_name, student.nickname, student.parent_name, student.group].join(' ')}
                    header={
                        <TableHeader>
                            <TableRow>
                                <TableHead>No.</TableHead>
                                <TableHead>Siswa</TableHead>
                                <TableHead className="hidden sm:table-cell">Orang tua / wali</TableHead>
                                <TableHead className="hidden md:table-cell">Sisa tagihan tercatat hingga bulan ini</TableHead>
                                <TableHead><span className="sr-only">Aksi</span></TableHead>
                            </TableRow>
                        </TableHeader>
                    }
                >
                    {(student, number) => (
                        <TableRow key={student.id}>
                            <TableCell className="w-12 text-center">{number}</TableCell>
                            <TableCell>
                                <Link className="font-semibold hover:underline" href={`/bayar-spp/${student.id}`}>{student.full_name}</Link>
                                <div className="text-xs text-slate-500">{student.group}</div>
                            </TableCell>
                            <TableCell data-label="Orang tua / wali" className="hidden sm:table-cell">{student.parent_name}</TableCell>
                            <TableCell data-label="Sisa tercatat s.d. bulan ini" className="hidden min-h-10 md:table-cell">{student.balance ? formatRupiah(student.balance) : '—'}</TableCell>
                            <TableCell data-actions="">
                                <Link href={`/bayar-spp/${student.id}`} className="flex items-center justify-end font-semibold text-court">
                                    Pilih <ChevronRight size={16} />
                                </Link>
                            </TableCell>
                        </TableRow>
                    )}
                </DataTable>
            </section>
        </AppLayout>
    );
}

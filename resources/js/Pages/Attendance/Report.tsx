import { ResponsiveSelect } from '@/components/ui/responsive-select';
import { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import AppLayout from '@/layouts/AppLayout';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { DataTable } from '@/components/ui/data-table';
import { TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { formatDateId, monthNameId } from '@/lib/utils';

type Session = { id: number; date: string; time: string; group: string; groupId: number; status: string };
type Person = { id: number; name: string; sessions: Session[] };
type Student = Person & { nickname: string; present: number; absent: number };
type Coach = Person & { head: number; assistant: number };
type Props = {
    students: Student[];
    coaches: Coach[];
    sessionCount: number;
    ageGroups: { id: number; name: string }[];
    filters: { from: string; to: string; age_group_id: number | null };
};

function monthRange(year: number, month: number) {
    const prefix = `${year}-${String(month).padStart(2, '0')}`;
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    return { from: `${prefix}-01`, to: `${prefix}-${lastDay}` };
}

function percentage(present: number, total: number) {
    return total ? `${Math.round(100 * present / total)}%` : '—';
}

export default function Report({ students, coaches, sessionCount, ageGroups, filters }: Props) {
    const [showStudents, setShowStudents] = useState(true);
    const [detail, setDetail] = useState<Person | null>(null);
    const form = useForm({ from: filters.from, to: filters.to, age_group_id: String(filters.age_group_id ?? '') });
    const [filterYear, filterMonth] = filters.from.split('-').map(Number);
    const fullMonth = filters.from.endsWith('-01') && filters.to === monthRange(filterYear, filterMonth).to;
    const [monthly, setMonthly] = useState(fullMonth);
    const [month, setMonth] = useState(filterMonth);
    const [year, setYear] = useState(String(filterYear));
    const rows: (Student | Coach)[] = showStudents ? students : coaches;
    const present = students.reduce((sum, student) => sum + student.present, 0);
    const total = students.reduce((sum, student) => sum + student.sessions.length, 0);
    const period = fullMonth ? `${monthNameId(filterMonth)} ${filterYear}` : `${formatDateId(filters.from)} – ${formatDateId(filters.to)}`;
    const group = ageGroups.find((item) => item.id === filters.age_group_id)?.name ?? 'Semua KU';

    return (
        <AppLayout title="Rekap Absensi" subtitle="Hanya sesi yang sudah diabsen dan tidak berstatus libur yang dihitung.">
            <Head title="Rekap Absensi" />
            <form className="mb-5 grid grid-cols-1 min-[25rem]:grid-cols-2 items-end gap-3 text-sm font-medium md:grid-cols-4"
                onSubmit={(event) => {
                    event.preventDefault();
                    if (monthly) {
                        const range = monthRange(Number(year), month);
                        form.transform((data) => ({ ...data, ...range }));
                    } else {
                        form.transform((data) => data);
                    }
                    form.get('/rekap-absensi', { preserveState: true });
                }}>
                <div className="col-span-full flex gap-1 rounded-lg bg-slate-200/70 p-1 sm:w-fit">
                    <Button type="button" className="flex-1" variant={monthly ? 'default' : 'ghost'}
                        aria-pressed={monthly} onClick={() => setMonthly(true)}>Bulanan</Button>
                    <Button type="button" className="flex-1" variant={!monthly ? 'default' : 'ghost'}
                        aria-pressed={!monthly} onClick={() => {
                            if (monthly && Number(year) >= 1000 && Number(year) <= 9999) {
                                form.setData({ ...form.data, ...monthRange(Number(year), month) });
                            }
                            setMonthly(false);
                        }}>Rentang tanggal</Button>
                </div>
                {monthly ? (
                    <>
                        <label className="min-w-0">Bulan
                            <ResponsiveSelect
                                label="Bulan"
                                className="mt-1"
                                value={month}
                                onValueChange={(nextValue) => setMonth(Number(nextValue))}
                                options={Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: monthNameId(i + 1) }))}
                            />
                        </label>
                        <label>Tahun
                            <Input className="mt-1" type="number" inputMode="numeric" min={1000} max={9999} required
                                value={year} onChange={(event) => setYear(event.target.value)} />
                        </label>
                    </>
                ) : (
                    <>
                        <label className="min-w-0">Dari tanggal
                            <Input className="mt-1 min-w-0 px-2" type="date" required value={form.data.from}
                                onChange={(event) => form.setData('from', event.target.value)} />
                        </label>
                        <label className="min-w-0">Sampai tanggal
                            <Input className="mt-1 min-w-0 px-2" type="date" min={form.data.from} required value={form.data.to}
                                onChange={(event) => form.setData('to', event.target.value)} />
                        </label>
                    </>
                )}
                <label className="min-w-0">Kelompok umur
                    <ResponsiveSelect
                        label="Kelompok umur"
                        className="mt-1"
                        value={form.data.age_group_id}
                        onValueChange={(nextValue) => form.setData('age_group_id', nextValue)}
                        options={[{ value: '', label: 'Semua KU' }, ...ageGroups.map((group) => ({ value: group.id, label: group.name }))]}
                    />
                </label>
                <Button disabled={form.processing}>{form.processing ? 'Memuat…' : 'Terapkan'}</Button>
                {Object.values(form.errors).map((message) => <p key={message} role="alert" className="col-span-full text-red-700">{message}</p>)}
            </form>
            <section className="mb-5 rounded-xl bg-primary px-4 py-5 text-white sm:px-6">
                <h2 className="text-sm font-medium text-sky-100">{group} · {period}</h2>
                <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                    {[
                        ['Sesi tercatat', sessionCount], ['Siswa terdaftar di sesi', students.length],
                        ['Kehadiran siswa', percentage(present, total)], ['Pelatih bertugas', coaches.length],
                    ].map(([label, value]) => (
                        <div key={label}>
                            <dt className="text-xs text-sky-100">{label}</dt>
                            <dd className="mt-1 text-2xl font-bold tabular-nums">{value}</dd>
                        </div>
                    ))}
                </dl>
            </section>
            <Card className="overflow-hidden">
                <div className="flex gap-2 border-b p-3">
                    <Button variant={showStudents ? 'default' : 'ghost'} aria-pressed={showStudents} onClick={() => setShowStudents(true)}>Siswa</Button>
                    <Button variant={!showStudents ? 'default' : 'ghost'} aria-pressed={!showStudents} onClick={() => setShowStudents(false)}>Pelatih</Button>
                </div>
                {!rows.length ? (
                    <p className="p-8 text-center text-sm text-slate-600">
                        {sessionCount ? 'Tidak ada data untuk pilihan ini.' : 'Belum ada absensi pada periode dan kelompok umur ini.'}
                    </p>
                ) : (
                    <DataTable
                        key={`${showStudents}-${period}-${group}`}
                        rows={rows}
                        label={showStudents ? 'siswa' : 'pelatih'}
                        searchText={(row) => [row.name, 'nickname' in row ? row.nickname : '', ...row.sessions.map((session) => session.group)].join(' ')}
                        header={
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-10 px-2 text-center">No.</TableHead>
                                    <TableHead className="px-2">{showStudents ? 'Siswa' : 'Pelatih'}</TableHead>
                                    <TableHead className="hidden sm:table-cell">{showStudents ? 'Hadir' : 'Head Coach'}</TableHead>
                                    <TableHead className="hidden sm:table-cell">{showStudents ? 'Tidak hadir' : 'Asisten Coach'}</TableHead>
                                    <TableHead className="px-2 text-right">{showStudents ? 'Kehadiran' : 'Total sesi'}</TableHead>
                                    <TableHead className="w-8 px-1"><span className="sr-only">Rincian</span></TableHead>
                                </TableRow>
                            </TableHeader>
                        }
                    >
                        {(row, number) => {
                            const student = 'present' in row;
                            const first = student ? row.present : row.head;
                            const second = student ? row.absent : row.assistant;
                            const groups = [...new Set(row.sessions.map((session) => session.group))].join(', ');
                            return (
                                <TableRow key={row.id}>
                                    <TableCell className="px-2 text-center text-slate-500">{number}</TableCell>
                                    <TableCell className="px-2">
                                        <button className="min-h-11 text-left font-semibold text-court hover:underline" onClick={() => setDetail(row)}>
                                            {row.name}
                                            <span className="block text-xs font-normal text-slate-600">{groups}</span>
                                        </button>
                                        <p className="text-xs text-slate-600 sm:hidden">
                                            {student ? `${first} hadir · ${second} tidak hadir` : `${first} Head Coach · ${second} Asisten Coach`}
                                        </p>
                                    </TableCell>
                                    <TableCell className="hidden sm:table-cell">{first}</TableCell>
                                    <TableCell className="hidden sm:table-cell">{second}</TableCell>
                                    <TableCell className="px-2 text-right font-semibold tabular-nums">
                                        {student ? percentage(first, row.sessions.length) : row.sessions.length}
                                        {student && <span className="block text-xs font-normal text-slate-600">{first}/{row.sessions.length} sesi</span>}
                                    </TableCell>
                                    <TableCell className="px-1">
                                        <Button variant="ghost" size="icon" aria-label={`Rincian ${row.name}`} onClick={() => setDetail(row)}><ChevronRight size={18} /></Button>
                                    </TableCell>
                                </TableRow>
                            );
                        }}
                    </DataTable>
                )}
            </Card>
            <Dialog open={!!detail} onOpenChange={(open) => { if (!open) setDetail(null); }}>
                <DialogContent className="max-h-[85dvh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{detail?.name}</DialogTitle>
                        <DialogDescription>{period} · {detail?.sessions.length} sesi</DialogDescription>
                    </DialogHeader>
                    <ul className="divide-y">
                        {detail?.sessions.map((session) => (
                            <li key={session.id}>
                                <Link className="flex items-center justify-between gap-2 py-4 text-sm hover:bg-slate-50"
                                    href={`/attendance?date=${session.date}&age_group_id=${session.groupId}&session_id=${session.id}`}>
                                    <span className="font-semibold">{formatDateId(session.date)}
                                        <span className="block text-xs font-normal text-slate-600">{session.group} · {session.time}</span>
                                    </span>
                                    <span className="ml-auto">{session.status}</span><ChevronRight size={16} />
                                </Link>
                            </li>
                        ))}
                    </ul>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}

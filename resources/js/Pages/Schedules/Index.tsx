import React, { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { CalendarPlus, Check, Copy, Pencil, Plus } from 'lucide-react';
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
import { DataTable } from '@/components/ui/data-table';
import { TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDateId } from '@/lib/utils';
import { AgeGroupOption, SharedProps } from '@/types';

interface RoutineScheduleRow {
    id: number;
    age_group_id: number;
    age_group_name: string;
    day_of_week: number;
    start_time: string;
    end_time: string | null;
    location: string;
    admin_contact_name: string;
    admin_contact_phone: string;
    is_active: boolean;
    effective_from: string | null;
}

interface SessionRow {
    id: number;
    age_group_id: number;
    age_group_name: string;
    session_date: string;
    start_time: string;
    end_time: string | null;
    location: string;
    effective_location: string;
    status: 'scheduled' | 'holiday' | 'relocated';
    override_location: string | null;
    notes: string | null;
    has_attendance: boolean;
}

interface SchedulesIndexProps {
    ageGroups: AgeGroupOption[];
    selectedKuId: number | null;
    routineSchedules: RoutineScheduleRow[];
    sessions: SessionRow[];
    publicScheduleUrl: string;
}

const DAYS = [
    { value: 1, label: 'Senin' },
    { value: 2, label: 'Selasa' },
    { value: 3, label: 'Rabu' },
    { value: 4, label: 'Kamis' },
    { value: 5, label: 'Jumat' },
    { value: 6, label: 'Sabtu' },
    { value: 7, label: 'Minggu' },
];

export default function SchedulesIndex({
    ageGroups,
    selectedKuId,
    routineSchedules,
    sessions,
    publicScheduleUrl,
}: SchedulesIndexProps) {
    const { auth } = usePage<SharedProps>().props;
    const isAdmin = auth.user?.role === 'admin';

    const [copied, setCopied] = useState(false);
    const [routineDialogOpen, setRoutineDialogOpen] = useState(false);
    const [editingRoutine, setEditingRoutine] = useState<RoutineScheduleRow | null>(null);

    const [extraSessionOpen, setExtraSessionOpen] = useState(false);
    const [sessionDialogOpen, setSessionDialogOpen] = useState(false);
    const [editingSession, setEditingSession] = useState<SessionRow | null>(null);

    const routineForm = useForm({
        age_group_id: ageGroups[0]?.id ? String(ageGroups[0].id) : '',
        day_of_week: '6',
        start_time: '08:00',
        end_time: '09:30',
        location: '',
        admin_contact_name: 'Admin MBD',
        admin_contact_phone: '081122334455',
        is_active: true,
    });

    const extraSessionForm = useForm({
        age_group_id: ageGroups[0]?.id ? String(ageGroups[0].id) : '',
        session_date: new Date().toISOString().slice(0, 10),
        start_time: '15:00',
        end_time: '17:00',
        location: '',
        notes: '',
    });

    const sessionForm = useForm({
        status: 'scheduled' as 'scheduled' | 'holiday' | 'relocated',
        override_location: '',
        notes: '',
    });

    const copyLink = async () => {
        try {
            await navigator.clipboard.writeText(publicScheduleUrl);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            // ignore
        }
    };

    const filterByKu = (val: string) => {
        router.get('/schedules', { age_group_id: val || undefined }, { preserveState: true, replace: true });
    };

    const openCreateRoutine = () => {
        setEditingRoutine(null);
        routineForm.clearErrors();
        routineForm.reset();
        routineForm.setData('age_group_id', ageGroups[0]?.id ? String(ageGroups[0].id) : '');
        setRoutineDialogOpen(true);
    };

    const openEditRoutine = (sch: RoutineScheduleRow) => {
        setEditingRoutine(sch);
        routineForm.clearErrors();
        routineForm.setData({
            age_group_id: String(sch.age_group_id),
            day_of_week: String(sch.day_of_week),
            start_time: sch.start_time,
            end_time: sch.end_time ?? '',
            location: sch.location,
            admin_contact_name: sch.admin_contact_name,
            admin_contact_phone: sch.admin_contact_phone,
            is_active: sch.is_active,
        });
        setRoutineDialogOpen(true);
    };

    const submitRoutine = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingRoutine) {
            routineForm.put(`/schedules/routine/${editingRoutine.id}`, {
                onSuccess: () => setRoutineDialogOpen(false),
            });
        } else {
            routineForm.post('/schedules/routine', {
                onSuccess: () => setRoutineDialogOpen(false),
            });
        }
    };

    const submitExtraSession = (e: React.FormEvent) => {
        e.preventDefault();
        extraSessionForm.post('/schedules/sessions', {
            onSuccess: () => {
                setExtraSessionOpen(false);
                extraSessionForm.reset();
            },
        });
    };

    const openEditSession = (session: SessionRow) => {
        setEditingSession(session);
        sessionForm.clearErrors();
        sessionForm.setData({
            status: session.status,
            override_location: session.override_location ?? '',
            notes: session.notes ?? '',
        });
        setSessionDialogOpen(true);
    };

    const submitSessionStatus = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingSession) return;
        sessionForm.put(`/schedules/sessions/${editingSession.id}`, {
            onSuccess: () => setSessionDialogOpen(false),
        });
    };

    const dayLabel = (day: number) => DAYS.find((d) => d.value === day)?.label ?? '-';

    return (
        <AppLayout
            title="Jadwal dan Lokasi Latihan"
            subtitle="Atur jadwal tiap kelompok umur, hari libur, dan perubahan lokasi latihan."
            actions={
                <>
                    <Button type="button" variant="outline" onClick={copyLink}>
                        {copied ? (
                            <>
                                <Check className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                                <span>Tautan Tersalin</span>
                            </>
                        ) : (
                            <>
                                <Copy className="h-4 w-4" aria-hidden="true" />
                                <span>Salin Tautan Orang Tua</span>
                            </>
                        )}
                    </Button>
                    {isAdmin && (
                        <>
                            <Button type="button" variant="outline" onClick={() => setExtraSessionOpen(true)}>
                                <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                                <span>Tambah Sesi Tanggal</span>
                            </Button>
                            <Button type="button" variant="accent" onClick={openCreateRoutine}>
                                <Plus className="h-4 w-4" aria-hidden="true" />
                                <span>Tambah Jadwal Rutin</span>
                            </Button>
                        </>
                    )}
                </>
            }
        >
            <Head title="Jadwal Latihan" />

            <div className="space-y-6">
                <div className="flex items-center gap-3">
                    <Label htmlFor="filter-ku">Filter KU:</Label>
                    <select
                        id="filter-ku"
                        value={selectedKuId ? String(selectedKuId) : ''}
                        onChange={(e) => filterByKu(e.target.value)}
                        className="min-h-[40px] rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-primary"
                    >
                        <option value="">Semua KU</option>
                        {ageGroups.map((ag) => (
                            <option key={ag.id} value={ag.id}>
                                {ag.name}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Upcoming Sessions */}
                <Card>
                    <CardHeader>
                        <CardTitle>Sesi Latihan Bertanggal (21 Hari Ke Depan)</CardTitle>
                        <CardDescription>
                            Perubahan pada satu tanggal hanya memengaruhi sesi tersebut. Sesi berikutnya tetap mengikuti jadwal rutin.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="p-0">
                        {sessions.length === 0 ? (
                            <div className="p-6 text-center text-sm text-slate-600">
                                Belum ada sesi terjadwal untuk periode ini.
                            </div>
                        ) : (
                            <DataTable
                                mobileCards
                                label="sesi latihan"
                                rows={sessions}
                                searchText={(s) => [
                                    formatDateId(s.session_date), s.age_group_name, s.start_time, s.end_time,
                                    s.effective_location, s.location, s.notes, s.status === 'holiday' ? 'Libur' : s.status
                                    === 'relocated' ? 'Pindah Tempat' : 'Sesuai Jadwal',
                                ].join(' ')}
                                header={
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead scope="col" className="w-14 text-center">No.</TableHead>
                                            <TableHead>Tanggal</TableHead>
                                            <TableHead>KU</TableHead>
                                            <TableHead>Jam</TableHead>
                                            <TableHead>Lokasi</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead className="text-right">Aksi</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                }
                            >
                                {(s, rowNumber) => (
                                    <TableRow key={s.id}>
                                        <TableCell className="text-center tabular-nums text-slate-500">{rowNumber}</TableCell>
                                        <TableCell className="font-medium tabular-nums">
                                            {formatDateId(s.session_date)}
                                        </TableCell>
                                        <TableCell data-label="Kelompok umur">
                                            <Badge variant="accent">{s.age_group_name}</Badge>
                                        </TableCell>
                                        <TableCell data-label="Jam" className="tabular-nums">
                                            {s.start_time}
                                            {s.end_time ? ` - ${s.end_time}` : ''}
                                        </TableCell>
                                        <TableCell data-label="Lokasi">
                                            <div>{s.effective_location}</div>
                                            {s.status === 'relocated' && (
                                                <div className="text-xs text-slate-500">Rutin: {s.location}</div>
                                            )}
                                            {s.notes && (
                                                <div className="text-xs text-slate-600">Catatan: {s.notes}</div>
                                            )}
                                        </TableCell>
                                        <TableCell data-label="Status">
                                            {s.status === 'holiday' && <Badge variant="danger">Libur</Badge>}
                                            {s.status === 'relocated' && <Badge variant="warning">Pindah Tempat</Badge>}
                                            {s.status === 'scheduled' && <Badge variant="success">Sesuai Jadwal</Badge>}
                                        </TableCell>
                                        <TableCell data-actions="" className="text-right">
                                            <Button type="button" variant="outline" size="sm" onClick={() => openEditSession(s)}>
                                                Ubah Status
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                )}
                            </DataTable>
                        )}
                    </CardContent>
                </Card>

                {/* Routine Schedules */}
                <Card>
                    <CardHeader>
                        <CardTitle>Jadwal Rutin Mingguan</CardTitle>
                        <CardDescription>
                            Perubahan jadwal rutin berlaku untuk sesi mendatang yang belum memiliki catatan absensi.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="p-0">
                        {routineSchedules.length === 0 ? (
                            <div className="p-6 text-center text-sm text-slate-600">
                                Belum ada jadwal rutin.
                            </div>
                        ) : (
                            <DataTable
                                mobileCards
                                label="jadwal rutin"
                                rows={routineSchedules}
                                searchText={(sch) => [
                                    sch.age_group_name, dayLabel(sch.day_of_week), sch.start_time, sch.end_time,
                                    sch.location, sch.admin_contact_name, sch.admin_contact_phone, sch.is_active ? 'Aktif'
                                    : 'Nonaktif',
                                ].join(' ')}
                                header={
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead scope="col" className="w-14 text-center">No.</TableHead>
                                            <TableHead>KU</TableHead>
                                            <TableHead>Hari & Jam</TableHead>
                                            <TableHead>Lokasi Rutin</TableHead>
                                            <TableHead>Kontak Admin</TableHead>
                                            <TableHead>Status</TableHead>
                                            {isAdmin && <TableHead className="text-right">Aksi</TableHead>}
                                        </TableRow>
                                    </TableHeader>
                                }
                            >
                                {(sch, rowNumber) => (
                                    <TableRow key={sch.id}>
                                        <TableCell className="text-center tabular-nums text-slate-500">{rowNumber}</TableCell>
                                        <TableCell className="font-semibold">{sch.age_group_name}</TableCell>
                                        <TableCell data-label="Hari dan jam" className="tabular-nums">
                                            {dayLabel(sch.day_of_week)}, {sch.start_time}
                                            {sch.end_time ? ` - ${sch.end_time}` : ''}
                                        </TableCell>
                                        <TableCell data-label="Lokasi rutin">{sch.location}</TableCell>
                                        <TableCell data-label="Kontak admin">
                                            <div>{sch.admin_contact_name}</div>
                                            <div className="text-xs text-slate-600 tabular-nums">{sch.admin_contact_phone}</div>
                                        </TableCell>
                                        <TableCell data-label="Status">
                                            {sch.is_active ? (
                                                <Badge variant="success">Aktif</Badge>
                                            ) : (
                                                <Badge variant="default">Nonaktif</Badge>
                                            )}
                                        </TableCell>
                                        {isAdmin && (
                                            <TableCell data-actions="" className="text-right">
                                                <Button type="button" variant="outline" size="sm" onClick={() => openEditRoutine(sch)}>
                                                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                                    <span>Ubah</span>
                                                </Button>
                                            </TableCell>
                                        )}
                                    </TableRow>
                                )}
                            </DataTable>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Routine Schedule Dialog */}
            <Dialog open={routineDialogOpen} onOpenChange={setRoutineDialogOpen}>
                <DialogContent className="max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{editingRoutine ? 'Ubah Jadwal Rutin' : 'Tambah Jadwal Rutin'}</DialogTitle>
                        <DialogDescription>Atur hari, jam, lokasi rutin, dan kontak admin untuk orang tua.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={submitRoutine} className="space-y-4">
                        {!editingRoutine && (
                            <div className="space-y-1.5">
                                <Label htmlFor="sch-ku">Kelompok Umur</Label>
                                <select
                                    id="sch-ku"
                                    value={routineForm.data.age_group_id}
                                    onChange={(e) => routineForm.setData('age_group_id', e.target.value)}
                                    required
                                    className="min-h-[40px] w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                                >
                                    {ageGroups.map((ag) => (
                                        <option key={ag.id} value={ag.id}>
                                            {ag.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}
                        <div className="grid gap-4 sm:grid-cols-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="sch-day">Hari</Label>
                                <select
                                    id="sch-day"
                                    value={routineForm.data.day_of_week}
                                    onChange={(e) => routineForm.setData('day_of_week', e.target.value)}
                                    className="min-h-[40px] w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                                >
                                    {DAYS.map((d) => (
                                        <option key={d.value} value={d.value}>
                                            {d.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="sch-start">Jam Mulai</Label>
                                <Input
                                    id="sch-start"
                                    type="time"
                                    value={routineForm.data.start_time}
                                    onChange={(e) => routineForm.setData('start_time', e.target.value)}
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="sch-end">Jam Selesai</Label>
                                <Input
                                    id="sch-end"
                                    type="time"
                                    value={routineForm.data.end_time}
                                    onChange={(e) => routineForm.setData('end_time', e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="sch-loc">Lokasi Latihan</Label>
                            <Input
                                id="sch-loc"
                                value={routineForm.data.location}
                                onChange={(e) => routineForm.setData('location', e.target.value)}
                                required
                            />
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="sch-cname">Nama Kontak Admin</Label>
                                <Input
                                    id="sch-cname"
                                    value={routineForm.data.admin_contact_name}
                                    onChange={(e) => routineForm.setData('admin_contact_name', e.target.value)}
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="sch-cphone">Nomor Kontak Admin</Label>
                                <Input
                                    id="sch-cphone"
                                    value={routineForm.data.admin_contact_phone}
                                    onChange={(e) => routineForm.setData('admin_contact_phone', e.target.value)}
                                    required
                                />
                            </div>
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                            <Button type="button" variant="outline" onClick={() => setRoutineDialogOpen(false)}>
                                Batal
                            </Button>
                            <Button type="submit" variant="accent" disabled={routineForm.processing}>
                                Simpan
                            </Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Extra Session Dialog */}
            <Dialog open={extraSessionOpen} onOpenChange={setExtraSessionOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Tambah Sesi Latihan Bertanggal</DialogTitle>
                        <DialogDescription>
                            Gunakan ini jika ada sesi tambahan atau dua sesi pada tanggal yang sama.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={submitExtraSession} className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="ex-ku">Kelompok Umur</Label>
                                <select
                                    id="ex-ku"
                                    value={extraSessionForm.data.age_group_id}
                                    onChange={(e) => extraSessionForm.setData('age_group_id', e.target.value)}
                                    className="min-h-[40px] w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                                >
                                    {ageGroups.map((ag) => (
                                        <option key={ag.id} value={ag.id}>
                                            {ag.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="ex-date">Tanggal Sesi</Label>
                                <Input
                                    id="ex-date"
                                    type="date"
                                    value={extraSessionForm.data.session_date}
                                    onChange={(e) => extraSessionForm.setData('session_date', e.target.value)}
                                    required
                                />
                            </div>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="ex-start">Jam Mulai</Label>
                                <Input
                                    id="ex-start"
                                    type="time"
                                    value={extraSessionForm.data.start_time}
                                    onChange={(e) => extraSessionForm.setData('start_time', e.target.value)}
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="ex-end">Jam Selesai</Label>
                                <Input
                                    id="ex-end"
                                    type="time"
                                    value={extraSessionForm.data.end_time}
                                    onChange={(e) => extraSessionForm.setData('end_time', e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="ex-loc">Lokasi</Label>
                            <Input
                                id="ex-loc"
                                value={extraSessionForm.data.location}
                                onChange={(e) => extraSessionForm.setData('location', e.target.value)}
                                required
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="ex-notes">Catatan (opsional)</Label>
                            <Input
                                id="ex-notes"
                                value={extraSessionForm.data.notes}
                                onChange={(e) => extraSessionForm.setData('notes', e.target.value)}
                            />
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                            <Button type="button" variant="outline" onClick={() => setExtraSessionOpen(false)}>
                                Batal
                            </Button>
                            <Button type="submit" variant="accent" disabled={extraSessionForm.processing}>
                                Simpan Sesi
                            </Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Session Status Override Dialog */}
            <Dialog open={sessionDialogOpen} onOpenChange={setSessionDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Ubah Status Sesi</DialogTitle>
                        <DialogDescription>
                            {editingSession
                                ? `${editingSession.age_group_name} - ${formatDateId(editingSession.session_date)} (${editingSession.start_time})`
                                : ''}
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={submitSessionStatus} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="sess-status">Status Sesi</Label>
                            <select
                                id="sess-status"
                                value={sessionForm.data.status}
                                onChange={(e) =>
                                    sessionForm.setData(
                                        'status',
                                        e.target.value as 'scheduled' | 'holiday' | 'relocated',
                                    )
                                }
                                className="min-h-[40px] w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                            >
                                <option value="scheduled">Sesuai Jadwal</option>
                                <option value="holiday">Libur</option>
                                <option value="relocated">Pindah Tempat</option>
                            </select>
                        </div>

                        {sessionForm.data.status === 'relocated' && (
                            <div className="space-y-1.5">
                                <Label htmlFor="sess-override-loc">Lokasi Pengganti</Label>
                                <Input
                                    id="sess-override-loc"
                                    value={sessionForm.data.override_location}
                                    onChange={(e) => sessionForm.setData('override_location', e.target.value)}
                                    placeholder="Masukkan lokasi latihan pengganti"
                                    required
                                />
                                {sessionForm.errors.override_location && (
                                    <p className="text-xs font-medium text-red-700">
                                        {sessionForm.errors.override_location}
                                    </p>
                                )}
                            </div>
                        )}

                        <div className="space-y-1.5">
                            <Label htmlFor="sess-notes">Catatan untuk Orang Tua (opsional)</Label>
                            <Input
                                id="sess-notes"
                                value={sessionForm.data.notes}
                                onChange={(e) => sessionForm.setData('notes', e.target.value)}
                                placeholder="Contoh: Lapangan utama dipakai turnamen"
                            />
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <Button type="button" variant="outline" onClick={() => setSessionDialogOpen(false)}>
                                Batal
                            </Button>
                            <Button type="submit" variant="accent" disabled={sessionForm.processing}>
                                Simpan Perubahan
                            </Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}

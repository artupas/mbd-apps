import React, { useRef, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AppLayout from '@/layouts/AppLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Check, Circle, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn, formatDateId } from '@/lib/utils';
import { AgeGroupOption } from '@/types';

interface SessionOption {
    id: number;
    start_time: string;
    end_time: string | null;
    location: string;
    status: 'scheduled' | 'holiday' | 'relocated';
    attendance_status: 'Libur' | 'Sudah diisi' | 'Belum diisi';
}

interface Participant {
    student_id: number;
    full_name: string;
    nickname: string;
    present: boolean;
}

interface AttendanceIndexProps {
    filters: {
        date: string;
        age_group_id: number | null;
        session_id: number | null;
    };
    ageGroups: AgeGroupOption[];
    sessions: SessionOption[];
    selectedSession: {
        id: number;
        age_group_id: number;
        session_date: string;
        start_time: string;
        end_time: string | null;
        location: string;
        status: 'scheduled' | 'holiday' | 'relocated';
        notes: string | null;
    } | null;
    coaches: { id: number; name: string }[];
    assistants: { id: number; name: string }[];
    existingAttendance: {
        id: number;
        coach_id: number | null;
        assistant_ids: number[];
        coach_name: string | null;
        recorded_at: string;
    } | null;
    participants: Participant[];
}

export default function AttendanceIndex({
    filters,
    ageGroups,
    sessions,
    selectedSession,
    coaches,
    assistants,
    existingAttendance,
    participants,
}: AttendanceIndexProps) {
    const searchInput = useRef<HTMLInputElement>(null);
    const [search, setSearch] = useState('');
    const [onlyAbsent, setOnlyAbsent] = useState(false);
    const headId = existingAttendance?.coach_id ?? null;
    const activeAssistantIds = (existingAttendance?.assistant_ids ?? []).filter((id) => assistants.some((coach) => coach.id === id));
    const { data, setData, post, processing, errors, isDirty, recentlySuccessful } = useForm({
        training_session_id: selectedSession?.id ?? 0,
        coach_id: coaches.some((coach) => coach.id === headId) ? headId : null,
        assistant_ids: activeAssistantIds,
        present_student_ids: participants.filter((student) => student.present).map((student) => student.student_id),
    });
    const candidates = assistants.filter((coach) => coach.id !== data.coach_id);
    const teamReady = data.coach_id !== null || data.assistant_ids.length > 0;
    const query = search.trim().toLowerCase();
    const visible = participants.filter((student) =>
        (!onlyAbsent || !data.present_student_ids.includes(student.student_id)) &&
        `${student.full_name} ${student.nickname}`.toLowerCase().includes(query),
    );
    const toggle = (ids: number[], id: number) => ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id];

    const navigateFilters = (nextDate: string, nextKu: string | number | null, nextSession?: string | number | null) => {
        if (processing || (isDirty && !window.confirm('Perubahan belum disimpan. Pindah sesi dan abaikan perubahan?'))) return;
        router.get(
            '/attendance',
            {
                date: nextDate,
                age_group_id: nextKu || undefined,
                session_id: nextSession || undefined,
            },
            { preserveState: false },
        );
    };

    const submit = (event: React.FormEvent) => {
        event.preventDefault();
        if (!selectedSession || processing || !teamReady) return;
        post('/attendance', { preserveScroll: true, onSuccess: () => setOnlyAbsent(false) });
    };

    const isHolidayNew = selectedSession?.status === 'holiday' && !existingAttendance;
    const presentCount = data.present_student_ids.length;
    const absentCount = Math.max(0, participants.length - presentCount);

    return (
        <AppLayout
            title="Absensi Harian"
            subtitle="Pilih tim pelatih, lalu ketuk nama siswa yang hadir."
        >
            <Head title="Absensi Harian" />

            <div className="space-y-3">
                {/* Filter Bar */}
                <Card>
                    <CardContent className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-3">
                        <div className="space-y-1.5">
                            <Label htmlFor="att-date">Tanggal Latihan</Label>
                            <Input
                                id="att-date"
                                type="date"
                                value={filters.date}
                                onChange={(e) => navigateFilters(e.target.value, filters.age_group_id)}
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="att-ku">Kelompok Umur</Label>
                            <select
                                id="att-ku"
                                value={filters.age_group_id ? String(filters.age_group_id) : ''}
                                onChange={(e) => navigateFilters(filters.date, e.target.value)}
                                className="min-h-[44px] w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm sm:min-h-[40px]"
                            >
                                {ageGroups.map((ag) => (
                                    <option key={ag.id} value={ag.id}>
                                        {ag.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="col-span-2 space-y-1.5 sm:col-span-1">
                            <Label htmlFor="att-session">Sesi Latihan</Label>
                            <select
                                id="att-session"
                                value={selectedSession ? String(selectedSession.id) : ''}
                                onChange={(e) => navigateFilters(filters.date, filters.age_group_id, e.target.value)}
                                disabled={sessions.length === 0}
                                className="min-h-[44px] w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm sm:min-h-[40px]"
                            >
                                {sessions.length === 0 ? (
                                    <option value="">Tidak ada sesi pada tanggal ini</option>
                                ) : (
                                    sessions.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.start_time}
                                            {s.end_time ? `-${s.end_time}` : ''} | {s.attendance_status}
                                        </option>
                                    ))
                                )}
                            </select>
                        </div>
                    </CardContent>
                </Card>

                {!selectedSession ? (
                    <Card>
                        <CardContent className="p-8 text-center text-sm text-slate-600">
                            Tidak ada sesi latihan pada tanggal {formatDateId(filters.date)} untuk kelompok umur yang dipilih.
                        </CardContent>
                    </Card>
                ) : (
                    <form onSubmit={submit} className="space-y-4">
                        <Card>
                            <CardHeader className="p-4 pb-2">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                        <CardTitle>
                                            Sesi {formatDateId(selectedSession.session_date)} ({selectedSession.start_time}
                                            {selectedSession.end_time ? ` - ${selectedSession.end_time}` : ''})
                                        </CardTitle>
                                        <CardDescription>Lokasi: {selectedSession.location}</CardDescription>
                                    </div>

                                    {selectedSession.status === 'holiday' ? (
                                        <Badge variant="danger">Libur</Badge>
                                    ) : existingAttendance ? (
                                        <Badge variant="success">Sudah diisi</Badge>
                                    ) : (
                                        <Badge variant="warning">Belum diisi</Badge>
                                    )}
                                </div>
                            </CardHeader>

                            <CardContent className="space-y-4 p-3 sm:p-5">
                                {isHolidayNew ? (
                                    <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-900">
                                        Sesi ini berstatus Libur dan tidak menerima pencatatan absensi baru.
                                    </div>
                                ) : (
                                    <>
                                        <fieldset disabled={processing} id="tim-pelatih" className="scroll-mt-24 space-y-3">
                                            <legend className="text-sm text-slate-600">Pilih minimal satu pelatih, baik Head Coach maupun Asisten Coach.</legend>
                                            <div className="grid gap-1.5 sm:max-w-sm">
                                                <Label htmlFor="att-coach">Head Coach</Label>
                                                <select id="att-coach" value={data.coach_id ?? ''}
                                                    className="min-h-12 w-full rounded-lg border bg-white px-3"
                                                    onChange={(event) => {
                                                        const id = Number(event.target.value) || null;
                                                        setData({ ...data, coach_id: id, assistant_ids: data.assistant_ids.filter((value) => value !== id) });
                                                    }}>
                                                    <option value="">Tanpa Head Coach</option>
                                                    {coaches.map((coach) => <option key={coach.id} value={coach.id}>{coach.name}</option>)}
                                                </select>
                                            </div>
                                            <p className="text-sm font-semibold">Asisten Coach</p>
                                            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                                                {candidates.map((coach) => {
                                                    const chosen = data.assistant_ids.includes(coach.id);
                                                    return (
                                                        <button key={coach.id} type="button" aria-pressed={chosen}
                                                            onClick={() => setData('assistant_ids', toggle(data.assistant_ids, coach.id))}
                                                            className={cn('flex min-h-12 min-w-0 items-center gap-1.5 rounded-lg border px-2 text-left text-xs font-semibold [overflow-wrap:anywhere] sm:gap-2 sm:px-4 sm:text-sm',
                                                                chosen && 'border-court bg-sky-50 text-court')}>
                                                            {chosen ? <Check size={18} /> : <Circle size={16} />}{coach.name}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                            {existingAttendance && activeAssistantIds.length < existingAttendance.assistant_ids.length && (
                                                <p className="text-sm text-amber-900">Ada asisten yang sudah tidak aktif. Periksa kembali tim sebelum menyimpan koreksi.</p>
                                            )}
                                            {(!coaches.length && !candidates.length) && (
                                                <p className="text-sm text-red-700">Hubungi admin untuk melengkapi tim pelatih sesi ini.</p>
                                            )}
                                        </fieldset>
                                        <div className="border-t pt-3">
                                            <div className="mb-3 flex items-center justify-between gap-2">
                                                <h2 className="font-bold">Siswa ({participants.length})</h2>
                                                <Button type="button" variant={onlyAbsent ? 'default' : 'outline'} aria-pressed={onlyAbsent}
                                                    onClick={() => setOnlyAbsent(!onlyAbsent)}>
                                                    {onlyAbsent ? 'Lihat semua' : `Tidak hadir (${absentCount})`}
                                                </Button>
                                            </div>
                                            <div className="relative">
                                                <Search className="absolute left-3 top-3 size-5 text-slate-500" />
                                                <Input ref={searchInput} type="search" placeholder="Cari nama atau panggilan" aria-label="Cari siswa"
                                                    className="h-11 pl-10 text-base" value={search}
                                                    onKeyDown={(event) => { if (event.key === 'Enter') event.preventDefault(); }}
                                                    onChange={(event) => setSearch(event.target.value)} />
                                            </div>
                                        </div>
                                        <div className="divide-y overflow-hidden rounded-lg border">
                                            {visible.map((student) => {
                                                const checked = data.present_student_ids.includes(student.student_id);
                                                return (
                                                    <button type="button" key={student.student_id} aria-pressed={checked} disabled={processing}
                                                        onClick={() => setData('present_student_ids', toggle(data.present_student_ids, student.student_id))}
                                                        className={cn('flex min-h-16 w-full touch-manipulation items-center justify-between gap-2 px-3 py-2 text-left active:bg-sky-100',
                                                            checked && 'bg-emerald-50')}>
                                                        <span className="text-sm font-semibold">{student.full_name}
                                                            <span className="block text-xs font-normal text-slate-600">{student.nickname}</span>
                                                        </span>
                                                        <span className={cn('flex shrink-0 items-center gap-2 text-sm font-semibold',
                                                            checked ? 'text-emerald-800' : 'text-slate-500')}>
                                                            {checked ? 'Hadir' : 'Tidak hadir'}
                                                            {checked ? <Check size={24} /> : <Circle size={22} />}
                                                        </span>
                                                    </button>
                                                );
                                            })}
                                            {!visible.length && <p className="p-4 text-center text-sm">
                                                {!participants.length ? 'Tidak ada siswa pada tanggal ini.' : onlyAbsent && !absentCount ? 'Semua siswa hadir.' : 'Tidak ada siswa yang cocok.'}
                                            </p>}
                                        </div>
                                        {participants.length > 0 && (
                                            <div className="h-24 lg:h-auto">
                                                <div className="fixed inset-x-0 bottom-[var(--mobile-nav-height)] z-20 border-t bg-white p-3 shadow-lg lg:static lg:shadow-none">
                                                    {Object.values(errors).map((message) => <p key={message} role="alert" className="mb-2 text-sm text-red-700">{message}</p>)}
                                                    <div className="flex items-center justify-between gap-2">
                                                        <div aria-live="polite" className="text-sm tabular-nums">
                                                            <strong>{presentCount}/{participants.length} hadir</strong>
                                                            <p className="text-xs text-slate-600">{absentCount} tidak hadir</p>
                                                        </div>
                                                        <Button type="button" variant="outline" aria-label="Cari di daftar siswa"
                                                            className="min-h-12 px-3 lg:hidden" onClick={() => {
                                                                searchInput.current?.focus();
                                                                searchInput.current?.scrollIntoView({ block: 'center' });
                                                            }}>
                                                            <Search size={19} />
                                                        </Button>
                                                        {teamReady ? (
                                                            <Button type="submit" variant="accent" className="min-h-12 flex-1 sm:max-w-xs" disabled={processing}>
                                                                {processing ? 'Menyimpan…' : recentlySuccessful && !isDirty ? 'Tersimpan' : existingAttendance ? 'Simpan koreksi' : 'Simpan absensi'}
                                                            </Button>
                                                        ) : (
                                                            <Button type="button" className="min-h-12 px-2 text-xs sm:text-sm" onClick={() => document.getElementById('tim-pelatih')?.scrollIntoView()}>
                                                                Pilih pelatih
                                                            </Button>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </>
                                )}
                            </CardContent>
                        </Card>
                    </form>
                )}
            </div>
        </AppLayout>
    );
}

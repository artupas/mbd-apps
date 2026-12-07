import React, { useEffect, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AppLayout from '@/layouts/AppLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatDateId } from '@/lib/utils';
import { AgeGroupOption } from '@/types';

interface SessionOption {
    id: number;
    start_time: string;
    end_time: string | null;
    location: string;
    status: 'scheduled' | 'holiday' | 'relocated';
    attendance_status: 'Libur' | 'Sudah Diisi' | 'Belum Diisi';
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
    existingAttendance: {
        id: number;
        coach_id: number;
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
    existingAttendance,
    participants,
}: AttendanceIndexProps) {
    const initialPresent = participants.filter((p) => p.present).map((p) => p.student_id);
    const [presentIds, setPresentIds] = useState<number[]>(initialPresent);
    const [coachId, setCoachId] = useState<string>(
        existingAttendance?.coach_id
            ? String(existingAttendance.coach_id)
            : coaches[0]?.id
              ? String(coaches[0].id)
              : '',
    );

    const { post, processing, errors, setData, transform } = useForm({
        training_session_id: selectedSession?.id ?? 0,
        coach_id: coachId,
        present_student_ids: initialPresent,
    });

    useEffect(() => {
        const nextPresent = participants.filter((p) => p.present).map((p) => p.student_id);
        setPresentIds(nextPresent);
        const nextCoach = existingAttendance?.coach_id
            ? String(existingAttendance.coach_id)
            : coaches[0]?.id
              ? String(coaches[0].id)
              : '';
        setCoachId(nextCoach);
        setData({
            training_session_id: selectedSession?.id ?? 0,
            coach_id: nextCoach,
            present_student_ids: nextPresent,
        });
    }, [selectedSession?.id, existingAttendance?.id, participants.length]);

    const navigateFilters = (nextDate: string, nextKu: string | number | null, nextSession?: string | number | null) => {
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

    const toggleStudent = (studentId: number) => {
        setPresentIds((prev) =>
            prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId],
        );
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedSession) return;

        transform(() => ({
            training_session_id: selectedSession.id,
            coach_id: Number(coachId),
            present_student_ids: presentIds,
        }));

        post('/attendance', { preserveScroll: true });
    };

    const isHolidayNew = selectedSession?.status === 'holiday' && !existingAttendance;
    const presentCount = presentIds.length;
    const absentCount = Math.max(0, participants.length - presentCount);

    return (
        <AppLayout
            title="Absensi Harian"
            subtitle="Pilih tanggal dan sesi latihan, tentukan pelatih yang memimpin, lalu centang siswa yang hadir."
        >
            <Head title="Absensi Harian" />

            <div className="space-y-6">
                {/* Filter Bar */}
                <Card>
                    <CardContent className="grid gap-4 p-4 sm:grid-cols-3">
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

                        <div className="space-y-1.5">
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
                            <CardHeader>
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
                                        <Badge variant="success">Sudah Diisi (Mode Koreksi)</Badge>
                                    ) : (
                                        <Badge variant="warning">Belum Diisi</Badge>
                                    )}
                                </div>
                            </CardHeader>

                            <CardContent className="space-y-4">
                                {isHolidayNew ? (
                                    <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-900">
                                        Sesi ini berstatus Libur dan tidak menerima pencatatan absensi baru.
                                    </div>
                                ) : (
                                    <>
                                        <div className="max-w-sm space-y-1.5">
                                            <Label htmlFor="att-coach">Pelatih yang Memimpin</Label>
                                            <select
                                                id="att-coach"
                                                value={coachId}
                                                onChange={(e) => setCoachId(e.target.value)}
                                                required
                                                className="min-h-[44px] w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm sm:min-h-[40px]"
                                            >
                                                <option value="">Pilih pelatih...</option>
                                                {coaches.map((c) => (
                                                    <option key={c.id} value={c.id}>
                                                        {c.name}
                                                    </option>
                                                ))}
                                            </select>
                                            {errors.coach_id && (
                                                <p className="text-xs font-medium text-red-700">{errors.coach_id}</p>
                                            )}
                                        </div>

                                        {errors.training_session_id && (
                                            <p className="text-xs font-medium text-red-700">{errors.training_session_id}</p>
                                        )}

                                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4">
                                            <p className="text-sm font-semibold text-[#14213D]">
                                                Daftar Peserta ({participants.length} siswa)
                                            </p>
                                            <p className="text-sm text-slate-700 tabular-nums">
                                                Hadir: <strong>{presentCount}</strong> | Tidak Hadir: <strong>{absentCount}</strong>
                                            </p>
                                        </div>

                                        {participants.length === 0 ? (
                                            <div className="rounded-md border border-dashed border-slate-300 p-6 text-center text-sm text-slate-600">
                                                Tidak ada siswa terdaftar di kelompok umur ini pada tanggal{' '}
                                                {formatDateId(selectedSession.session_date)}.
                                            </div>
                                        ) : (
                                            <div className="divide-y divide-slate-200 rounded-md border border-slate-200">
                                                {participants.map((student) => {
                                                    const checked = presentIds.includes(student.student_id);
                                                    const checkboxId = `student-${student.student_id}`;
                                                    return (
                                                        <label
                                                            key={student.student_id}
                                                            htmlFor={checkboxId}
                                                            className="flex min-h-[52px] cursor-pointer items-center justify-between gap-3 px-4 py-2.5 hover:bg-slate-50"
                                                        >
                                                            <div className="flex items-center gap-3">
                                                                <Checkbox
                                                                    id={checkboxId}
                                                                    checked={checked}
                                                                    onCheckedChange={() => toggleStudent(student.student_id)}
                                                                />
                                                                <div>
                                                                    <p className="text-sm font-semibold text-[#14213D]">
                                                                        {student.full_name}
                                                                    </p>
                                                                    <p className="text-xs text-slate-600">
                                                                        Panggilan: {student.nickname}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                            <Badge variant={checked ? 'success' : 'default'}>
                                                                {checked ? 'Hadir' : 'Tidak Hadir'}
                                                            </Badge>
                                                        </label>
                                                    );
                                                })}
                                            </div>
                                        )}

                                        {participants.length > 0 && (
                                            <div className="flex justify-end pt-2">
                                                <Button type="submit" variant="accent" disabled={processing || !coachId}>
                                                    {processing
                                                        ? 'Menyimpan...'
                                                        : existingAttendance
                                                          ? 'Simpan Koreksi Absensi'
                                                          : 'Simpan Absensi'}
                                                </Button>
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

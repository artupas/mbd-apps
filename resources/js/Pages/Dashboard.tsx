import React, { useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import { CalendarDays, Check, Copy, Plus, Users } from 'lucide-react';
import AppLayout from '@/layouts/AppLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDateId } from '@/lib/utils';
import { SharedProps } from '@/types';

interface UpcomingSession {
    id: number;
    age_group_id: number;
    age_group_name: string;
    session_date: string;
    start_time: string;
    end_time: string | null;
    location: string;
    status: 'scheduled' | 'holiday' | 'relocated';
    has_attendance: boolean;
}

interface DashboardProps {
    summary: {
        active_students: number;
        active_kus: number;
        active_coaches: number | null;
    };
    upcomingSessions: UpcomingSession[];
    publicScheduleUrl: string;
}

export default function Dashboard({ summary, upcomingSessions, publicScheduleUrl }: DashboardProps) {
    const { auth } = usePage<SharedProps>().props;
    const isAdmin = auth.user?.role === 'admin';
    const [copied, setCopied] = useState(false);

    const [manualCopy, setManualCopy] = useState(false);

    const copyPublicLink = async () => {
        try {
            await navigator.clipboard.writeText(publicScheduleUrl);
            setManualCopy(false);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            setManualCopy(true);
        }
    };

    const statusBadge = (status: UpcomingSession['status']) => {
        if (status === 'holiday') return <Badge variant="danger">Libur</Badge>;
        if (status === 'relocated') return <Badge variant="warning">Pindah Tempat</Badge>;
        return <Badge variant="success">Terjadwal</Badge>;
    };

    const summaryCards = (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Card>
                <CardHeader className="pb-2">
                    <CardDescription>Siswa Aktif</CardDescription>
                    <CardTitle className="text-2xl tabular-nums">{summary.active_students}</CardTitle>
                </CardHeader>
                <CardContent>
                    <Link href="/students" className="inline-flex items-center gap-1.5 text-xs font-semibold text-court hover:underline">
                        <Users className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Lihat daftar siswa</span>
                    </Link>
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="pb-2">
                    <CardDescription>Kelompok Umur Aktif</CardDescription>
                    <CardTitle className="text-2xl tabular-nums">{summary.active_kus}</CardTitle>
                </CardHeader>
                <CardContent>
                    <Link href="/schedules" className="inline-flex items-center gap-1.5 text-xs font-semibold text-court hover:underline">
                        <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Kelola jadwal latihan</span>
                    </Link>
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="pb-2">
                    <CardDescription>Jadwal untuk Orang Tua</CardDescription>
                    <CardTitle className="truncate text-sm font-medium text-slate-700">
                        {publicScheduleUrl}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <Button type="button" variant="outline" size="sm" onClick={copyPublicLink}>
                        {copied ? (
                            <>
                                <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                                <span>Tersalin</span>
                            </>
                        ) : (
                            <>
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Salin tautan jadwal</span>
                            </>
                        )}
                    </Button>
                    {manualCopy && (
                        <label className="mt-3 block text-sm">
                            Salin tautan jadwal secara manual
                            <input autoFocus readOnly value={publicScheduleUrl}
                                onFocus={(event) => event.currentTarget.select()}
                                className="mt-1 w-full rounded-md border px-3 py-2" />
                        </label>
                    )}
                </CardContent>
            </Card>
        </div>
    );

    return (
        <AppLayout
            title="Dasbor Klub"
            subtitle={
                isAdmin
                    ? 'Ringkasan operasional klub dan jadwal latihan tujuh hari ke depan.'
                    : 'Daftar sesi latihan kelompok umur Anda dalam 7 hari ke depan.'
            }
            actions={
                <>
                    <Button asChild variant="accent">
                        <Link href="/attendance">Isi Absensi Hari Ini</Link>
                    </Button>
                    {isAdmin && (
                        <Button asChild variant="outline">
                            <Link href="/students/create">
                                <Plus className="h-4 w-4" aria-hidden="true" />
                                <span>Tambah Siswa</span>
                            </Link>
                        </Button>
                    )}
                </>
            }
        >
            <Head title="Dasbor Klub" />

            <div className="space-y-6">
                {isAdmin && summaryCards}

                <Card>
                    <CardHeader>
                        <CardTitle>Sesi Latihan 7 Hari Mendatang</CardTitle>
                        <CardDescription>
                            Pilih sesi untuk mengisi atau melihat absensi.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {upcomingSessions.length === 0 ? (
                            <div className="rounded-md border border-dashed border-slate-300 p-6 text-center text-sm text-slate-600">
                                Belum ada sesi terjadwal dalam 7 hari mendatang.
                                {isAdmin && ' Tambahkan jadwal rutin di menu Jadwal Latihan.'}
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-200">
                                {upcomingSessions.map((session) => (
                                    <div
                                        key={session.id}
                                        className="flex flex-col justify-between gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                                    >
                                        <div className="space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="font-semibold text-primary">
                                                    {session.age_group_name}
                                                </span>
                                                {statusBadge(session.status)}
                                                {session.has_attendance && (
                                                    <Badge variant="default">Absensi Tercatat</Badge>
                                                )}
                                            </div>
                                            <p className="text-sm text-slate-700 tabular-nums">
                                                {formatDateId(session.session_date)} | {session.start_time}
                                                {session.end_time ? ` - ${session.end_time}` : ''} | {session.location}
                                            </p>
                                        </div>

                                        {session.status !== 'holiday' && (
                                        <div className="flex items-center gap-2">
                                            <Button asChild variant="outline" size="sm">
                                                <Link href={`/attendance?date=${session.session_date}&age_group_id=${session.age_group_id}&session_id=${session.id}`}>
                                                    {session.has_attendance ? 'Lihat absensi' : 'Isi absensi'}
                                                </Link>
                                            </Button>
                                        </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
                {!isAdmin && summaryCards}
            </div>
        </AppLayout>
    );
}

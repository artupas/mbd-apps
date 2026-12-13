import { clubName } from '@/lib/club';
import ClubLogo from '@/components/ClubLogo';
import React from 'react';
import { Head, router } from '@inertiajs/react';
import { CalendarDays, Check, MapPin, Phone } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn, formatDateId } from '@/lib/utils';

interface PublicAgeGroup {
    id: number;
    name: string;
    min_age: number;
    max_age: number;
}

interface RoutineSchedule {
    id: number;
    day_name: string;
    start_time: string;
    end_time: string | null;
    location: string;
}

interface PublicSession {
    id: number;
    session_date: string;
    day_name: string;
    start_time: string;
    end_time: string | null;
    location: string;
    regular_location: string;
    status: 'scheduled' | 'holiday' | 'relocated';
    notes: string | null;
}

interface PublicScheduleProps {
    ageGroups: PublicAgeGroup[];
    selectedKuId: number | null;
    routineSchedules: RoutineSchedule[];
    sessions: PublicSession[];
    adminContact: {
        name: string;
        phone: string;
    } | null;
}

export default function PublicSchedule({
    ageGroups,
    selectedKuId,
    routineSchedules,
    sessions,
    adminContact,
}: PublicScheduleProps) {
    const selectKu = (kuId: number) => {
        router.get('/jadwal', { ku: kuId }, { preserveScroll: true });
    };

    const selectedKu = ageGroups.find((ag) => ag.id === selectedKuId);

    const statusBadge = (status: PublicSession['status']) => {
        if (status === 'holiday') {
            return <Badge variant="danger">Libur</Badge>;
        }
        if (status === 'relocated') {
            return <Badge variant="warning">Pindah Tempat</Badge>;
        }
        return <Badge variant="success">Sesuai Jadwal</Badge>;
    };

    return (
        <div className="min-h-screen bg-background text-primary">
            <Head title="Jadwal Latihan Klub" />

            <header className="club-banner text-white">
                <div className="mx-auto max-w-2xl px-4 py-5 pl-24 sm:pl-28 relative">
                    <ClubLogo className="absolute left-4 top-1/2 size-16 -translate-y-1/2 sm:size-20" />
                    <p className="text-xs font-semibold uppercase tracking-wider text-skyline">
                        {clubName}
                    </p>
                    <h1 className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">
                        Jadwal dan Lokasi Latihan
                    </h1>
                    <p className="mt-1 text-sm text-slate-200">
                        Informasi jadwal resmi untuk orang tua dan wali siswa.
                    </p>
                </div>
            </header>

            <main className="mx-auto max-w-2xl space-y-5 px-4 py-5">
                {/* KU Selector */}
                <section aria-label="Pilih Kelompok Umur">
                    <p className="mb-2 text-sm font-semibold text-slate-600">
                        Pilih kelompok umur
                    </p>
                    {ageGroups.length === 0 ? (
                        <Card>
                            <CardContent className="p-4 text-sm text-slate-600">
                                Belum ada kelompok umur aktif yang tersedia.
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="flex flex-wrap gap-2">
                            {ageGroups.map((ag) => {
                                const active = ag.id === selectedKuId;
                                return (
                                    <button
                                        key={ag.id}
                                        type="button"
                                        aria-pressed={active}
                                        onClick={() => selectKu(ag.id)}
                                        className={cn(
                                            'inline-flex items-center gap-2 min-h-[44px] rounded-md border px-4 py-2 text-sm font-semibold transition-colors',
                                            active
                                                ? 'border-accent bg-accent text-white'
                                                : 'border-slate-300 bg-white text-primary hover:bg-slate-50',
                                        )}
                                    >
                                        {active && <Check className="h-4 w-4" aria-hidden="true" />}
                                        {ag.name}
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </section>

                {/* Upcoming dated sessions */}
                <section aria-label="Jadwal Sesi 14 Hari Mendatang" className="space-y-3">
                    <h2 className="text-base font-bold text-primary">
                        Sesi Mendatang {selectedKu ? `(${selectedKu.name})` : ''}
                    </h2>

                    {sessions.length === 0 ? (
                        <Card>
                            <CardContent className="p-5 text-sm text-slate-600">
                                Belum ada sesi latihan terjadwal untuk 14 hari ke depan.
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="space-y-3">
                            {sessions.map((session, index) => (
                                <Card
                                    key={session.id}
                                    className={cn(
                                        session.status === 'holiday' && 'border-red-200 bg-red-50/40',
                                        session.status === 'relocated' && 'border-amber-300 bg-amber-50/40',
                                    )}
                                >
                                    <CardContent className="space-y-2 p-4">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex items-center gap-2 font-semibold text-primary">
                                                <CalendarDays className="h-4 w-4 text-slate-500" aria-hidden="true" />
                                                <span>
                                                    {session.day_name}, {formatDateId(session.session_date)}
                                                </span>
                                            </div>
                                            {statusBadge(session.status)}
                                        </div>

                                        <p className={cn("font-semibold tabular-nums text-primary", index === 0 ? "text-3xl tracking-tight" : "text-lg")}>
                                            {session.start_time}
                                            {session.end_time ? ` - ${session.end_time} WIB` : ' WIB'}
                                        </p>

                                        {session.status !== 'holiday' && (
                                            <div className="flex items-start gap-2 text-sm text-slate-700">
                                                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-court" aria-hidden="true" />
                                                <div>
                                                    <p className="font-medium text-primary">{session.location}</p>
                                                    {session.status === 'relocated' && (
                                                        <p className="text-xs text-slate-600">
                                                            Lokasi rutin: {session.regular_location}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                        {session.notes && (
                                            <p className="rounded bg-white/80 px-2.5 py-1.5 text-xs text-slate-700">
                                                Catatan: {session.notes}
                                            </p>
                                        )}
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </section>

                {/* Routine schedule reference */}
                {routineSchedules.length > 0 && (
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm">Jadwal Rutin Mingguan</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            {routineSchedules.map((sch) => (
                                <div
                                    key={sch.id}
                                    className="flex flex-col justify-between gap-1 border-t border-slate-100 pt-2 text-sm first:border-t-0 first:pt-0 sm:flex-row sm:items-center"
                                >
                                    <span className="font-medium text-primary">
                                        Setiap {sch.day_name}, {sch.start_time}
                                        {sch.end_time ? ` - ${sch.end_time}` : ''}
                                    </span>
                                    <span className="text-slate-600">{sch.location}</span>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                )}
                {/* Admin Contact */}
                {adminContact && (
                    <Card className="border-slate-200 bg-white">
                        <CardContent className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                            <div className="flex items-start gap-3">
                                <Phone className="mt-0.5 h-5 w-5 shrink-0 text-court" aria-hidden="true" />
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                        Kontak Admin Jadwal
                                    </p>
                                    <p className="text-sm font-semibold text-primary">{adminContact.name}</p>
                                    <p className="text-sm text-slate-700 tabular-nums">{adminContact.phone}</p>
                                </div>
                            </div>
                            <a
                                href={`tel:${adminContact.phone.replace(/\s+/g, '')}`}
                                className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-primary hover:bg-slate-50"
                            >
                                Hubungi Admin
                            </a>
                        </CardContent>
                    </Card>
                )}

            </main>
        </div>
    );
}

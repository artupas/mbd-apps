import React, { useMemo, useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import AppLayout from '@/layouts/AppLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AgeGroupOption } from '@/types';

interface StudentsCreateProps {
    ageGroups: AgeGroupOption[];
    defaultRegisteredAt: string;
}

function calculateAgeOnDate(birthDateStr: string, refDateStr: string): number | null {
    if (!birthDateStr || !refDateStr) return null;
    const birth = new Date(`${birthDateStr}T00:00:00`);
    const ref = new Date(`${refDateStr}T00:00:00`);
    if (Number.isNaN(birth.getTime()) || Number.isNaN(ref.getTime()) || birth > ref) {
        return null;
    }

    let age = ref.getFullYear() - birth.getFullYear();
    const monthDiff = ref.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && ref.getDate() < birth.getDate())) {
        age -= 1;
    }
    return age;
}

export default function StudentsCreate({ ageGroups, defaultRegisteredAt }: StudentsCreateProps) {
    const [manualOverride, setManualOverride] = useState(false);

    const { data, setData, post, processing, errors } = useForm({
        full_name: '',
        nickname: '',
        birth_place: '',
        birth_date: '',
        address: '',
        school_origin: '',
        parent_name: '',
        parent_phone: '',
        registered_at: defaultRegisteredAt,
        age_group_id: '',
    });

    const suggestion = useMemo(() => {
        const age = calculateAgeOnDate(data.birth_date, data.registered_at);
        if (age === null) {
            return { age: null, matching: [] as AgeGroupOption[] };
        }
        const matching = ageGroups.filter(
            (ag) => (ag.min_age ?? 0) <= age && age <= (ag.max_age ?? 99),
        );
        return { age, matching };
    }, [data.birth_date, data.registered_at, ageGroups]);

    const handleDateChange = (field: 'birth_date' | 'registered_at', value: string) => {
        const nextBirth = field === 'birth_date' ? value : data.birth_date;
        const nextReg = field === 'registered_at' ? value : data.registered_at;

        const age = calculateAgeOnDate(nextBirth, nextReg);
        if (!manualOverride && age !== null) {
            const matches = ageGroups.filter(
                (ag) => (ag.min_age ?? 0) <= age && age <= (ag.max_age ?? 99),
            );
            if (matches.length === 1) {
                setData((prev) => ({
                    ...prev,
                    [field]: value,
                    age_group_id: String(matches[0].id),
                }));
                return;
            }
        }
        setData(field, value);
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/students');
    };

    return (
        <AppLayout
            title="Tambah Siswa Baru"
            subtitle="Isi profil siswa, periksa saran kelompok umur, dan pilih KU aktif."
            actions={
                <Button asChild variant="outline">
                    <Link href="/students">Kembali ke Daftar</Link>
                </Button>
            }
        >
            <Head title="Tambah Siswa" />

            <Card className="max-w-3xl">
                <CardHeader>
                    <CardTitle>Formulir Pendaftaran Siswa</CardTitle>
                    <CardDescription>
                        Saran kelompok umur dihitung otomatis dari usia siswa pada tanggal pendaftaran.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={submit} className="space-y-5">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="full_name">Nama Lengkap</Label>
                                <Input
                                    id="full_name"
                                    value={data.full_name}
                                    onChange={(e) => setData('full_name', e.target.value)}
                                    required
                                />
                                {errors.full_name && <p className="text-xs font-medium text-red-700">{errors.full_name}</p>}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="nickname">Nama Panggilan</Label>
                                <Input
                                    id="nickname"
                                    value={data.nickname}
                                    onChange={(e) => setData('nickname', e.target.value)}
                                    required
                                />
                                {errors.nickname && <p className="text-xs font-medium text-red-700">{errors.nickname}</p>}
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="birth_place">Tempat Lahir</Label>
                                <Input
                                    id="birth_place"
                                    value={data.birth_place}
                                    onChange={(e) => setData('birth_place', e.target.value)}
                                    required
                                />
                                {errors.birth_place && <p className="text-xs font-medium text-red-700">{errors.birth_place}</p>}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="birth_date">Tanggal Lahir</Label>
                                <Input
                                    id="birth_date"
                                    type="date"
                                    value={data.birth_date}
                                    onChange={(e) => handleDateChange('birth_date', e.target.value)}
                                    required
                                />
                                {errors.birth_date && <p className="text-xs font-medium text-red-700">{errors.birth_date}</p>}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="registered_at">Tanggal Pendaftaran</Label>
                                <Input
                                    id="registered_at"
                                    type="date"
                                    value={data.registered_at}
                                    onChange={(e) => handleDateChange('registered_at', e.target.value)}
                                    required
                                />
                                {errors.registered_at && <p className="text-xs font-medium text-red-700">{errors.registered_at}</p>}
                            </div>
                        </div>

                        <div className="rounded-md border border-slate-200 bg-slate-50 p-4 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <Label htmlFor="age_group_id">Kelompok Umur (KU) Aktif</Label>
                                {suggestion.age !== null && (
                                    <span className="text-xs font-medium text-slate-700">
                                        Usia saat daftar: {suggestion.age} tahun
                                        {suggestion.matching.length === 1 &&
                                            ` (Saran sistem: ${suggestion.matching[0].name})`}
                                        {suggestion.matching.length > 1 &&
                                            ` (Cocok dengan ${suggestion.matching.map((m) => m.name).join(', ')}, silakan pilih)`}
                                        {suggestion.matching.length === 0 &&
                                            ' (Tidak ada KU yang cocok otomatis, silakan pilih)'}
                                    </span>
                                )}
                            </div>
                            <select
                                id="age_group_id"
                                value={data.age_group_id}
                                onChange={(e) => {
                                    setManualOverride(true);
                                    setData('age_group_id', e.target.value);
                                }}
                                required
                                className="min-h-[44px] w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-[#14213D] sm:min-h-[40px]"
                            >
                                <option value="">Pilih kelompok umur...</option>
                                {ageGroups.map((ag) => (
                                    <option key={ag.id} value={ag.id}>
                                        {ag.name} ({ag.min_age} - {ag.max_age} tahun)
                                    </option>
                                ))}
                            </select>
                            {errors.age_group_id && <p className="text-xs font-medium text-red-700">{errors.age_group_id}</p>}
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="school_origin">Asal Sekolah</Label>
                            <Input
                                id="school_origin"
                                value={data.school_origin}
                                onChange={(e) => setData('school_origin', e.target.value)}
                                required
                            />
                            {errors.school_origin && <p className="text-xs font-medium text-red-700">{errors.school_origin}</p>}
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="address">Alamat</Label>
                            <textarea
                                id="address"
                                rows={3}
                                value={data.address}
                                onChange={(e) => setData('address', e.target.value)}
                                required
                                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-[#14213D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C]"
                            />
                            {errors.address && <p className="text-xs font-medium text-red-700">{errors.address}</p>}
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="parent_name">Nama Orang Tua / Wali</Label>
                                <Input
                                    id="parent_name"
                                    value={data.parent_name}
                                    onChange={(e) => setData('parent_name', e.target.value)}
                                    required
                                />
                                {errors.parent_name && <p className="text-xs font-medium text-red-700">{errors.parent_name}</p>}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="parent_phone">Nomor Kontak Orang Tua / Wali</Label>
                                <Input
                                    id="parent_phone"
                                    type="tel"
                                    value={data.parent_phone}
                                    onChange={(e) => setData('parent_phone', e.target.value)}
                                    placeholder="081234567890"
                                    required
                                />
                                {errors.parent_phone && <p className="text-xs font-medium text-red-700">{errors.parent_phone}</p>}
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <Button asChild variant="outline">
                                <Link href="/students">Batal</Link>
                            </Button>
                            <Button type="submit" variant="accent" disabled={processing}>
                                {processing ? 'Menyimpan...' : 'Simpan Siswa'}
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </AppLayout>
    );
}

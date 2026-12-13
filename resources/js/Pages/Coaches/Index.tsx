import React, { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Pencil, Plus } from 'lucide-react';
import AppLayout from '@/layouts/AppLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
import { AgeGroupOption } from '@/types';

interface CoachRow {
    id: number;
    name: string;
    phone: string | null;
    email: string | null;
    is_active: boolean;
    age_group_ids: number[];
    age_groups: { id: number; name: string; is_active: boolean }[];
}

interface CoachesIndexProps {
    coaches: CoachRow[];
    ageGroups: AgeGroupOption[];
}

export default function CoachesIndex({ coaches, ageGroups }: CoachesIndexProps) {
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editing, setEditing] = useState<CoachRow | null>(null);

    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
        name: '',
        phone: '',
        email: '',
        password: '',
        age_group_ids: [] as number[],
    });

    const openCreate = () => {
        setEditing(null);
        clearErrors();
        reset();
        setDialogOpen(true);
    };

    const openEdit = (coach: CoachRow) => {
        setEditing(coach);
        clearErrors();
        setData({
            name: coach.name,
            phone: coach.phone ?? '',
            email: coach.email ?? '',
            password: '',
            age_group_ids: coach.age_group_ids,
        });
        setDialogOpen(true);
    };

    const toggleKuSelection = (kuId: number) => {
        if (data.age_group_ids.includes(kuId)) {
            setData(
                'age_group_ids',
                data.age_group_ids.filter((id) => id !== kuId),
            );
        } else {
            setData('age_group_ids', [...data.age_group_ids, kuId]);
        }
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editing) {
            put(`/coaches/${editing.id}`, {
                onSuccess: () => setDialogOpen(false),
            });
        } else {
            post('/coaches', {
                onSuccess: () => setDialogOpen(false),
            });
        }
    };

    const toggleActive = (coach: CoachRow) => {
        router.patch(`/coaches/${coach.id}/toggle`, {}, { preserveScroll: true });
    };

    return (
        <AppLayout
            title="Pelatih dan Penugasan"
            subtitle="Kelola akun pelatih dan kelompok umur yang mereka latih."
            actions={
                <Button type="button" variant="accent" onClick={openCreate}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Tambah Pelatih</span>
                </Button>
            }
        >
            <Head title="Pelatih" />

            <Card>
                <CardContent className="p-0">
                    {coaches.length === 0 ? (
                        <div className="p-8 text-center text-sm text-slate-600">
                            Belum ada data pelatih. Klik Tambah Pelatih untuk mendaftarkan pelatih.
                        </div>
                    ) : (
                        <DataTable
                            mobileCards
                            label="pelatih"
                            rows={coaches}
                            searchText={(coach) => [
                                coach.name, coach.email, coach.phone, coach.age_groups.map((ag) => ag.name).join(' ')
                                || 'Belum ada penugasan', coach.is_active ? 'Aktif' : 'Nonaktif',
                            ].join(' ')}
                            header={
                                <TableHeader>
                                    <TableRow>
                                        <TableHead scope="col" className="w-14 text-center">No.</TableHead>
                                        <TableHead>Nama Pelatih</TableHead>
                                        <TableHead>Kontak & Email</TableHead>
                                        <TableHead>Penugasan KU</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right">Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                            }
                        >
                            {(coach, rowNumber) => (
                                <TableRow key={coach.id}>
                                    <TableCell className="text-center tabular-nums text-slate-500">{rowNumber}</TableCell>
                                    <TableCell className="font-semibold">{coach.name}</TableCell>
                                    <TableCell data-label="Kontak">
                                        <div className="text-sm">{coach.email ?? '-'}</div>
                                        <div className="text-xs text-slate-600 tabular-nums">{coach.phone ?? '-'}</div>
                                    </TableCell>
                                    <TableCell data-label="Penugasan KU">
                                        {coach.age_groups.length === 0 ? (
                                            <span className="text-xs text-slate-500">Belum ada penugasan</span>
                                        ) : (
                                            <div className="flex flex-wrap gap-1.5">
                                                {coach.age_groups.map((ag) => (
                                                    <Badge key={ag.id} variant="accent">
                                                        {ag.name}
                                                    </Badge>
                                                ))}
                                            </div>
                                        )}
                                    </TableCell>
                                    <TableCell data-label="Status">
                                        {coach.is_active ? (
                                            <Badge variant="success">Aktif</Badge>
                                        ) : (
                                            <Badge variant="default">Nonaktif</Badge>
                                        )}
                                    </TableCell>
                                    <TableCell data-actions="" className="text-right">
                                        <div className="inline-flex items-center gap-2">
                                            <Button type="button" variant="outline" size="sm" onClick={() => openEdit(coach)}>
                                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                                <span>Ubah</span>
                                            </Button>
                                            <Button type="button" variant="outline" size="sm" onClick={() => toggleActive(coach)}>
                                                {coach.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            )}
                        </DataTable>
                    )}
                </CardContent>
            </Card>

            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{editing ? `Ubah ${editing.name}` : 'Tambah Pelatih'}</DialogTitle>
                        <DialogDescription>
                            Pelatih hanya dapat mengakses siswa, absensi, dan jadwal pada KU yang ditugaskan.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={submit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="coach-name">Nama Pelatih</Label>
                            <Input
                                id="coach-name"
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                placeholder="Contoh: Coach Budi"
                                required
                            />
                            {errors.name && <p className="text-xs font-medium text-red-700">{errors.name}</p>}
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="coach-phone">Nomor Telepon / WhatsApp</Label>
                            <Input
                                id="coach-phone"
                                value={data.phone}
                                onChange={(e) => setData('phone', e.target.value)}
                                placeholder="081234567890"
                            />
                            {errors.phone && <p className="text-xs font-medium text-red-700">{errors.phone}</p>}
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="coach-email">Email Login</Label>
                            <Input
                                id="coach-email"
                                type="email"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                placeholder="pelatih@mbd.my.id"
                                required
                            />
                            {errors.email && <p className="text-xs font-medium text-red-700">{errors.email}</p>}
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="coach-password">
                                {editing ? 'Kata Sandi Baru (opsional)' : 'Kata Sandi Login'}
                            </Label>
                            <Input
                                id="coach-password"
                                type="password"
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                required={!editing}
                            />
                            {errors.password && <p className="text-xs font-medium text-red-700">{errors.password}</p>}
                        </div>

                        <div className="space-y-2">
                            <Label>Kelompok Umur yang Ditangani</Label>
                            <div className="grid grid-cols-2 gap-2 rounded-md border border-slate-200 p-3">
                                {ageGroups.map((ag) => (
                                    <label key={ag.id} className="flex items-center gap-2 text-sm">
                                        <input
                                            type="checkbox"
                                            checked={data.age_group_ids.includes(ag.id)}
                                            onChange={() => toggleKuSelection(ag.id)}
                                            className="h-4 w-4 rounded border-slate-300 text-court focus:ring-ring"
                                        />
                                        <span>{ag.name}</span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                                Batal
                            </Button>
                            <Button type="submit" variant="accent" disabled={processing}>
                                {processing ? 'Menyimpan...' : 'Simpan'}
                            </Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}

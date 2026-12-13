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

interface AgeGroupRow {
    id: number;
    name: string;
    min_age: number;
    max_age: number;
    is_active: boolean;
    active_students_count: number;
    coaches_count: number;
}

interface AgeGroupsIndexProps {
    ageGroups: AgeGroupRow[];
}

export default function AgeGroupsIndex({ ageGroups }: AgeGroupsIndexProps) {
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editing, setEditing] = useState<AgeGroupRow | null>(null);

    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
        name: '',
        min_age: '6',
        max_age: '9',
    });

    const openCreate = () => {
        setEditing(null);
        clearErrors();
        reset();
        setDialogOpen(true);
    };

    const openEdit = (ag: AgeGroupRow) => {
        setEditing(ag);
        clearErrors();
        setData({
            name: ag.name,
            min_age: String(ag.min_age),
            max_age: String(ag.max_age),
        });
        setDialogOpen(true);
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editing) {
            put(`/age-groups/${editing.id}`, {
                onSuccess: () => setDialogOpen(false),
            });
        } else {
            post('/age-groups', {
                onSuccess: () => setDialogOpen(false),
            });
        }
    };

    const toggleActive = (ag: AgeGroupRow) => {
        router.patch(`/age-groups/${ag.id}/toggle`, {}, { preserveScroll: true });
    };

    return (
        <AppLayout
            title="Kelompok Umur (KU)"
            subtitle="Kelola kelompok umur, rentang usia untuk saran pendaftaran, dan status aktif."
            actions={
                <Button type="button" variant="accent" onClick={openCreate}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Tambah KU</span>
                </Button>
            }
        >
            <Head title="Kelompok Umur" />

            <Card>
                <CardContent className="p-0">
                    {ageGroups.length === 0 ? (
                        <div className="p-8 text-center text-sm text-slate-600">
                            Belum ada kelompok umur. Klik Tambah KU untuk membuat kelompok umur pertama.
                        </div>
                    ) : (
                        <DataTable
                            mobileCards
                            label="kelompok usia"
                            rows={ageGroups}
                            searchText={(ag) => [
                                ag.name, ag.min_age, '-', ag.max_age, 'tahun', ag.active_students_count,
                                ag.coaches_count, ag.is_active ? 'Aktif' : 'Nonaktif',
                            ].join(' ')}
                            header={
                                <TableHeader>
                                    <TableRow>
                                        <TableHead scope="col" className="w-14 text-center">No.</TableHead>
                                        <TableHead>Nama KU</TableHead>
                                        <TableHead>Rentang Usia</TableHead>
                                        <TableHead>Siswa Aktif</TableHead>
                                        <TableHead>Pelatih</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right">Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                            }
                        >
                            {(ag, rowNumber) => (
                                <TableRow key={ag.id}>
                                    <TableCell className="text-center tabular-nums text-slate-500">{rowNumber}</TableCell>
                                    <TableCell className="font-semibold">{ag.name}</TableCell>
                                    <TableCell data-label="Rentang usia" className="tabular-nums">
                                        {ag.min_age} - {ag.max_age} tahun
                                    </TableCell>
                                    <TableCell data-label="Siswa aktif" className="tabular-nums">{ag.active_students_count}</TableCell>
                                    <TableCell data-label="Pelatih" className="tabular-nums">{ag.coaches_count}</TableCell>
                                    <TableCell data-label="Status">
                                        {ag.is_active ? (
                                            <Badge variant="success">Aktif</Badge>
                                        ) : (
                                            <Badge variant="default">Nonaktif</Badge>
                                        )}
                                    </TableCell>
                                    <TableCell data-actions="" className="text-right">
                                        <div className="inline-flex items-center gap-2">
                                            <Button type="button" variant="outline" size="sm" onClick={() => openEdit(ag)}>
                                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                                <span>Ubah</span>
                                            </Button>
                                            <Button type="button" variant="outline" size="sm" onClick={() => toggleActive(ag)}>
                                                {ag.is_active ? 'Nonaktifkan' : 'Aktifkan'}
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
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{editing ? `Ubah ${editing.name}` : 'Tambah Kelompok Umur'}</DialogTitle>
                        <DialogDescription>
                            Rentang usia digunakan untuk menyarankan KU saat pendaftaran siswa baru.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={submit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="ku-name">Nama Kelompok Umur</Label>
                            <Input
                                id="ku-name"
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                placeholder="Contoh: KU-12"
                                required
                            />
                            {errors.name && <p className="text-xs font-medium text-red-700">{errors.name}</p>}
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="ku-min">Usia Minimum (tahun)</Label>
                                <Input
                                    id="ku-min"
                                    type="number"
                                    min={3}
                                    max={25}
                                    value={data.min_age}
                                    onChange={(e) => setData('min_age', e.target.value)}
                                    required
                                />
                                {errors.min_age && <p className="text-xs font-medium text-red-700">{errors.min_age}</p>}
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="ku-max">Usia Maksimum (tahun)</Label>
                                <Input
                                    id="ku-max"
                                    type="number"
                                    min={3}
                                    max={30}
                                    value={data.max_age}
                                    onChange={(e) => setData('max_age', e.target.value)}
                                    required
                                />
                                {errors.max_age && <p className="text-xs font-medium text-red-700">{errors.max_age}</p>}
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

import React, { useState } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowRightLeft, CreditCard, Pencil } from 'lucide-react';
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
import { formatDateId, formatRupiah, monthNameId } from '@/lib/utils';
import { AgeGroupOption, SharedProps } from '@/types';

interface MembershipHistory {
    id: number;
    age_group_id: number;
    age_group_name: string;
    age_group_is_active: boolean;
    start_date: string;
    end_date: string | null;
    notes: string | null;
}

interface StudentDetail {
    id: number;
    full_name: string;
    nickname: string;
    birth_place: string;
    birth_date: string;
    address: string;
    school_origin: string;
    parent_name: string;
    parent_phone: string;
    registered_at: string;
    current_age_group: {
        id: number;
        name: string;
        start_date: string;
    } | null;
    membership_histories: MembershipHistory[];
}

interface PaymentRow {
    id: number;
    payment_date: string;
    method: string | null;
    total_amount: number;
    notes: string | null;
    allocations: {
        id: number;
        year: number;
        month: number;
        amount: number;
    }[];
}

interface StudentsShowProps {
    payments?: PaymentRow[];
    student: StudentDetail;
    activeAgeGroups: AgeGroupOption[];
}

export default function StudentsShow({ student, activeAgeGroups, payments = [] }: StudentsShowProps) {
    const { auth } = usePage<SharedProps>().props;
    const isAdmin = auth.user?.role === 'admin';

    const [editOpen, setEditOpen] = useState(false);
    const [transferOpen, setTransferOpen] = useState(false);

    const editForm = useForm({
        full_name: student.full_name,
        nickname: student.nickname,
        birth_place: student.birth_place,
        birth_date: student.birth_date,
        address: student.address,
        school_origin: student.school_origin,
        parent_name: student.parent_name,
        parent_phone: student.parent_phone,
    });

    const transferForm = useForm({
        age_group_id: '',
        effective_date: new Date().toISOString().slice(0, 10),
        notes: '',
    });

    const submitEdit = (e: React.FormEvent) => {
        e.preventDefault();
        editForm.put(`/students/${student.id}`, {
            onSuccess: () => setEditOpen(false),
        });
    };

    const submitTransfer = (e: React.FormEvent) => {
        e.preventDefault();
        transferForm.post(`/students/${student.id}/transfer`, {
            onSuccess: () => {
                setTransferOpen(false);
                transferForm.reset();
            },
        });
    };

    return (
        <AppLayout
            title={student.full_name}
            subtitle={`Panggilan: ${student.nickname}`}
            actions={
                <>
                    <Button asChild variant="outline">
                        <Link href="/students">Kembali</Link>
                    </Button>
                    {isAdmin && (
                        <>
                            <Button asChild variant="outline">
                                <Link href={`/bayar-spp/${student.id}`}>
                                    <CreditCard className="h-4 w-4" aria-hidden="true" />
                                    <span>Bayar SPP</span>
                                </Link>
                            </Button>
                            <Button type="button" variant="outline" onClick={() => setEditOpen(true)}>
                                <Pencil className="h-4 w-4" aria-hidden="true" />
                                <span>Ubah Profil</span>
                            </Button>
                            <Button type="button" variant="accent" onClick={() => setTransferOpen(true)}>
                                <ArrowRightLeft className="h-4 w-4" aria-hidden="true" />
                                <span>Pindah KU</span>
                            </Button>
                        </>
                    )}
                </>
            }
        >
            <Head title={`Profil Siswa · ${student.full_name}`} />

            <div className="space-y-6">
                <div className="grid gap-6 lg:grid-cols-3">
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle>Biodata Siswa</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <dl className="grid gap-4 text-sm sm:grid-cols-2">
                                <div>
                                    <dt className="text-slate-500">Nama Lengkap</dt>
                                    <dd className="font-semibold">{student.full_name}</dd>
                                </div>
                                <div>
                                    <dt className="text-slate-500">Nama Panggilan</dt>
                                    <dd className="font-semibold">{student.nickname}</dd>
                                </div>
                                <div>
                                    <dt className="text-slate-500">Tempat, Tanggal Lahir</dt>
                                    <dd className="tabular-nums">
                                        {student.birth_place}, {formatDateId(student.birth_date)}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-slate-500">Tanggal Pendaftaran</dt>
                                    <dd className="tabular-nums">{formatDateId(student.registered_at)}</dd>
                                </div>
                                <div>
                                    <dt className="text-slate-500">Asal Sekolah</dt>
                                    <dd>{student.school_origin}</dd>
                                </div>
                                <div>
                                    <dt className="text-slate-500">Orang Tua / Wali</dt>
                                    <dd>
                                        {student.parent_name}{' '}
                                        <span className="text-slate-600 tabular-nums">({student.parent_phone})</span>
                                    </dd>
                                </div>
                                <div className="sm:col-span-2">
                                    <dt className="text-slate-500">Alamat</dt>
                                    <dd>{student.address}</dd>
                                </div>
                            </dl>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Keanggotaan Aktif</CardTitle>
                            <CardDescription>Kelompok umur siswa saat ini.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            {student.current_age_group ? (
                                <>
                                    <Badge variant="accent" className="px-3 py-1 text-sm">
                                        {student.current_age_group.name}
                                    </Badge>
                                    <p className="text-sm text-slate-600 tabular-nums">
                                        Berlaku mulai {formatDateId(student.current_age_group.start_date)}
                                    </p>
                                </>
                            ) : (
                                <p className="text-sm text-slate-600">Belum memiliki keanggotaan aktif.</p>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {isAdmin && (
                    <Card id="riwayat-spp" className="scroll-mt-24 lg:scroll-mt-4">
                        <CardHeader>
                            <CardTitle>Riwayat Pembayaran SPP</CardTitle>
                            <CardDescription>
                                Riwayat pembayaran tetap melekat pada siswa meskipun siswa berpindah kelompok umur.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="p-0">
                            {payments.length === 0 ? (
                                <div className="p-6 text-center text-sm text-slate-600">
                                    Belum ada transaksi pembayaran.
                                </div>
                            ) : (
                                <DataTable
                                    mobileCards
                                    label="pembayaran"
                                    rows={payments}
                                    searchText={(p) => [
                                        formatDateId(p.payment_date), p.total_amount, formatRupiah(p.total_amount), p.method, p.notes,
                                        ...p.allocations.map((a) => [monthNameId(a.month), a.year,
                                        formatRupiah(a.amount)].join(' ')),
                                    ].join(' ')}
                                    header={
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead scope="col" className="w-14 text-center">No.</TableHead>
                                                <TableHead>Tanggal Bayar</TableHead>
                                                <TableHead>Total</TableHead>
                                                <TableHead>Rincian Alokasi</TableHead>
                                                <TableHead>Catatan</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                    }
                                >
                                    {(p, rowNumber) => (
                                        <TableRow key={p.id}>
                                            <TableCell className="text-center tabular-nums text-slate-500">{rowNumber}</TableCell>
                                            <TableCell className="font-medium tabular-nums">
                                                {formatDateId(p.payment_date)}
                                                <Link className="block text-xs text-court underline" href={`/bayar-spp/bukti/${p.id}`}>{p.method ? p.method + ' · ' : ''}Lihat bukti</Link>
                                            </TableCell>
                                            <TableCell data-label="Total" className="font-semibold tabular-nums">
                                                {formatRupiah(p.total_amount)}
                                            </TableCell>
                                            <TableCell data-label="Alokasi">
                                                <ul className="space-y-1 text-xs">
                                                    {p.allocations.map((a) => (
                                                        <li key={a.id} className="tabular-nums">
                                                            {monthNameId(a.month)} {a.year}:{' '}
                                                            <strong>{formatRupiah(a.amount)}</strong>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </TableCell>
                                            <TableCell data-label="Catatan">{p.notes ?? '-'}</TableCell>
                                        </TableRow>
                                    )}
                                </DataTable>
                            )}
                        </CardContent>
                    </Card>
                )}

                <Card>
                    <CardHeader>
                        <CardTitle>Riwayat Keanggotaan Kelompok Umur</CardTitle>
                        <CardDescription>
                            Periode keanggotaan bertanggal menentukan daftar siswa pada sesi absensi di tanggal terkait.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="p-0">
                        <DataTable
                            mobileCards
                            label="riwayat kelompok"
                            rows={student.membership_histories}
                            searchText={(item) => [
                                item.age_group_name, item.age_group_is_active ? '' : 'Nonaktif',
                                formatDateId(item.start_date), item.end_date ? formatDateId(item.end_date) : 'Aktif',
                                item.notes,
                            ].join(' ')}
                            header={
                                <TableHeader>
                                    <TableRow>
                                        <TableHead scope="col" className="w-14 text-center">No.</TableHead>
                                        <TableHead>Kelompok Umur</TableHead>
                                        <TableHead>Tanggal Mulai</TableHead>
                                        <TableHead>Tanggal Berakhir</TableHead>
                                        <TableHead>Catatan</TableHead>
                                    </TableRow>
                                </TableHeader>
                            }
                        >
                            {(item, rowNumber) => (
                                <TableRow key={item.id}>
                                    <TableCell className="text-center tabular-nums text-slate-500">{rowNumber}</TableCell>
                                    <TableCell className="font-semibold">
                                        {item.age_group_name}
                                        {!item.age_group_is_active && (
                                            <span className="ml-2 text-xs font-normal text-slate-500">(Nonaktif)</span>
                                        )}
                                    </TableCell>
                                    <TableCell data-label="Tanggal mulai" className="tabular-nums">{formatDateId(item.start_date)}</TableCell>
                                    <TableCell data-label="Tanggal akhir" className="tabular-nums">
                                        {item.end_date ? (
                                            formatDateId(item.end_date)
                                        ) : (
                                            <Badge variant="success">Aktif</Badge>
                                        )}
                                    </TableCell>
                                    <TableCell data-label="Catatan">{item.notes ?? '-'}</TableCell>
                                </TableRow>
                            )}
                        </DataTable>
                    </CardContent>
                </Card>
            </div>

            {/* Edit Profile Dialog */}
            <Dialog open={editOpen} onOpenChange={setEditOpen}>
                <DialogContent className="max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Ubah Profil Siswa</DialogTitle>
                        <DialogDescription>Perbarui data identitas dan kontak orang tua.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={submitEdit} className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="edit-full-name">Nama Lengkap</Label>
                                <Input
                                    id="edit-full-name"
                                    value={editForm.data.full_name}
                                    onChange={(e) => editForm.setData('full_name', e.target.value)}
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="edit-nickname">Nama Panggilan</Label>
                                <Input
                                    id="edit-nickname"
                                    value={editForm.data.nickname}
                                    onChange={(e) => editForm.setData('nickname', e.target.value)}
                                    required
                                />
                            </div>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="edit-birth-place">Tempat Lahir</Label>
                                <Input
                                    id="edit-birth-place"
                                    value={editForm.data.birth_place}
                                    onChange={(e) => editForm.setData('birth_place', e.target.value)}
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="edit-birth-date">Tanggal Lahir</Label>
                                <Input
                                    id="edit-birth-date"
                                    type="date"
                                    value={editForm.data.birth_date}
                                    onChange={(e) => editForm.setData('birth_date', e.target.value)}
                                    required
                                />
                                {editForm.errors.birth_date && (
                                    <p className="text-xs font-medium text-red-700">{editForm.errors.birth_date}</p>
                                )}
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="edit-school">Asal Sekolah</Label>
                            <Input
                                id="edit-school"
                                value={editForm.data.school_origin}
                                onChange={(e) => editForm.setData('school_origin', e.target.value)}
                                required
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="edit-address">Alamat</Label>
                            <textarea
                                id="edit-address"
                                rows={3}
                                value={editForm.data.address}
                                onChange={(e) => editForm.setData('address', e.target.value)}
                                required
                                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                            />
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="edit-parent-name">Nama Orang Tua / Wali</Label>
                                <Input
                                    id="edit-parent-name"
                                    value={editForm.data.parent_name}
                                    onChange={(e) => editForm.setData('parent_name', e.target.value)}
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="edit-parent-phone">Nomor Kontak</Label>
                                <Input
                                    id="edit-parent-phone"
                                    value={editForm.data.parent_phone}
                                    onChange={(e) => editForm.setData('parent_phone', e.target.value)}
                                    required
                                />
                            </div>
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                            <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
                                Batal
                            </Button>
                            <Button type="submit" variant="accent" disabled={editForm.processing}>
                                Simpan Perubahan
                            </Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Transfer KU Dialog */}
            <Dialog open={transferOpen} onOpenChange={setTransferOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Pindah Kelompok Umur</DialogTitle>
                        <DialogDescription>
                            Keanggotaan lama akan ditutup sehari sebelum tanggal efektif, dan keanggotaan baru dimulai pada tanggal efektif.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={submitTransfer} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="transfer-ku">Kelompok Umur Tujuan</Label>
                            <select
                                id="transfer-ku"
                                value={transferForm.data.age_group_id}
                                onChange={(e) => transferForm.setData('age_group_id', e.target.value)}
                                required
                                className="min-h-[44px] w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm sm:min-h-[40px]"
                            >
                                <option value="">Pilih KU tujuan...</option>
                                {activeAgeGroups
                                    .filter((ag) => ag.id !== student.current_age_group?.id)
                                    .map((ag) => (
                                        <option key={ag.id} value={ag.id}>
                                            {ag.name}
                                        </option>
                                    ))}
                            </select>
                            {transferForm.errors.age_group_id && (
                                <p className="text-xs font-medium text-red-700">{transferForm.errors.age_group_id}</p>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="transfer-date">Tanggal Efektif</Label>
                            <Input
                                id="transfer-date"
                                type="date"
                                value={transferForm.data.effective_date}
                                onChange={(e) => transferForm.setData('effective_date', e.target.value)}
                                required
                            />
                            {transferForm.errors.effective_date && (
                                <p className="text-xs font-medium text-red-700">{transferForm.errors.effective_date}</p>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="transfer-notes">Catatan (opsional)</Label>
                            <Input
                                id="transfer-notes"
                                value={transferForm.data.notes}
                                onChange={(e) => transferForm.setData('notes', e.target.value)}
                                placeholder="Contoh: Kenaikan KU semester baru"
                            />
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <Button type="button" variant="outline" onClick={() => setTransferOpen(false)}>
                                Batal
                            </Button>
                            <Button type="submit" variant="accent" disabled={transferForm.processing}>
                                {transferForm.processing ? 'Memproses...' : 'Simpan Perpindahan'}
                            </Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}

import { clubName } from '@/lib/club';
import ClubLogo from '@/components/ClubLogo';
import { Head, Link } from '@inertiajs/react';
import { Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDateId, formatRupiah, monthNameId } from '@/lib/utils';

type Payment = {
    id: number;
    student_id: number;
    student: string;
    phone: string;
    group: string | null;
    date: string;
    method: string | null;
    total_amount: number;
    notes: string | null;
    allocations: { year: number; month: number; amount: number }[];
};

export default function Receipt({ payment }: { payment: Payment }) {
    const reference = `SPP-${String(payment.id).padStart(6, '0')}`;
    const phone = payment.phone.replace(/\D/g, '').replace(/^0/, '62');
    const items = payment.allocations.map((item) => ({
        label: `${monthNameId(item.month)} ${item.year}`,
        value: formatRupiah(item.amount),
    }));
    const message = [
        `Bukti pembayaran SPP ${clubName} · ${reference}`, payment.student, formatDateId(payment.date),
        ...items.map((item) => `${item.label}: ${item.value}`),
        `Total diterima: ${formatRupiah(payment.total_amount)}`, 'Terima kasih.',
    ].join('\n');

    return (
        <main className="min-h-screen bg-slate-50 px-4 py-10 text-primary print:bg-white">
            <Head title={`Bukti Pembayaran SPP · ${reference}`} />
            <article className="mx-auto max-w-md rounded-xl border bg-white p-6 shadow-sm print:border-0 print:shadow-none">
                <ClubLogo className="mx-auto size-20" />
                <h1 className="mt-3 text-center text-xl font-bold">Pembayaran berhasil</h1>
                <p className="mt-1 text-center text-sm text-slate-600">{clubName} · <span className="whitespace-nowrap">{reference}</span></p>
                <div className="my-5 border-y border-dashed py-4 text-sm">
                    <p className="font-semibold">{payment.student}</p>
                    <p>KU saat ini: <span className="whitespace-nowrap">{payment.group ?? '-'}</span></p>
                    <p>{formatDateId(payment.date)} · {payment.method ?? 'Metode tidak tercatat'}</p>
                </div>
                {items.map((item) => (
                    <p key={item.label} className="mb-2 flex justify-between text-sm">
                        <span>{item.label}</span>{item.value}
                    </p>
                ))}
                <p className="mt-4 flex justify-between border-t pt-4 text-lg font-bold">
                    <span>Total diterima</span>{formatRupiah(payment.total_amount)}
                </p>
                {payment.notes && <p className="mt-3 break-words text-sm">{payment.notes}</p>}
                <div className="mt-6 grid gap-3 print:hidden">
                    <Button onClick={() => window.print()}><Printer size={16} /> Cetak bukti</Button>
                    {phone && <Button variant="outline" asChild>
                        <a target="_blank" rel="noreferrer" href={`https://wa.me/${phone}?text=${encodeURIComponent(message)}`}>Buka WhatsApp wali</a>
                    </Button>}
                    <Button variant="accent" asChild><Link href="/bayar-spp">Pembayaran baru</Link></Button>
                    <Link className="text-center text-sm underline" href={`/students/${payment.student_id}#riwayat-spp`}>Riwayat pembayaran siswa</Link>
                </div>
            </article>
        </main>
    );
}

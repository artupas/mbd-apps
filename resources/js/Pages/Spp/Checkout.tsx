import { ResponsiveSelect } from '@/components/ui/responsive-select';
import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, Check, Plus, ShoppingCart, X } from 'lucide-react';
import AppLayout from '@/layouts/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn, formatRupiah, monthNameId } from '@/lib/utils';

type Period = { year: number; month: number };
type Item = Period & { amount: number };
type Props = {
    student: { id: number; full_name: string; current_age_group_name: string; parent_name: string };
    bills: (Period & { remaining_amount: number; paid_amount: number })[];
    defaultMonthlyFee: number;
    defaultPaymentDate: string;
};

const key = (item: Period) => item.year * 100 + item.month;
const periodName = (item: Period) => `${monthNameId(item.month)} ${item.year}`;

export default function Checkout({ student, bills, defaultMonthlyFee, defaultPaymentDate }: Props) {
    const [year, setYear] = useState(Number(defaultPaymentDate.slice(0, 4)));
    const [cart, setCart] = useState<Item[]>([]);
    const [review, setReview] = useState(false);
    const [method, setMethod] = useState('Tunai');
    const [date, setDate] = useState(defaultPaymentDate);
    const [notes, setNotes] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const billMap = new Map(bills.map((bill) => [key(bill), bill]));
    const balance = (item: Period) => billMap.get(key(item))?.remaining_amount ?? defaultMonthlyFee;
    const months = Array.from({ length: 12 }, (_, index) => ({ year, month: index + 1 }));
    const selected = (item: Period) => cart.some((row) => key(row) === key(item));
    const available = months.filter((item) => balance(item) > 0 && !selected(item));
    const total = cart.reduce((sum, item) => sum + item.amount, 0);
    const invalid = !cart.length || cart.some((item) => item.amount < 1 || item.amount > balance(item));
    const add = (items: Period[]) => setCart([
        ...cart, ...items.map((item) => ({ ...item, amount: balance(item) })),
    ].sort((a, b) => key(a) - key(b)));
    const remove = (item: Period) => {
        setCart(cart.filter((row) => key(row) !== key(item)));
        if (cart.length === 1) setReview(false);
    };
    const changeStep = (next: boolean) => {
        setReview(next);
        setError('');
        window.scrollTo(0, 0);
    };
    const submit = () => {
        if (busy || invalid || !date) return;
        setBusy(true);
        setError('');
        router.post(`/bayar-spp/${student.id}`, {
            payment_date: date, method, notes, total_amount: total, allocations: cart,
        }, {
            onError: (errors) => setError(Object.values(errors).join(' ')),
            onFinish: () => setBusy(false),
            replace: true,
        });
    };

    return (
        <AppLayout title={review ? 'Checkout SPP' : 'Pilih tagihan'}
            subtitle={review ? 'Langkah 3 dari 3 · Periksa pembayaran sebelum menyimpan.' : 'Langkah 2 dari 3 · Pilih satu atau beberapa bulan.'}>
            <Head title={`Bayar SPP · ${student.full_name}`} />
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-primary p-5 text-white">
                <div>
                    <h2 className="text-lg font-bold">{student.full_name}</h2>
                    <p className="text-sm text-slate-200">{student.current_age_group_name} · {/^(wali|orang tua)\s/i.test(student.parent_name) ? student.parent_name : `Wali ${student.parent_name}`}</p>
                </div>
                {review
                    ? <button disabled={busy} className="flex items-center gap-2 text-sm" onClick={() => changeStep(false)}><ArrowLeft size={16} /> Ubah pilihan pembayaran</button>
                    : <Link href="/bayar-spp" className="flex items-center gap-2 text-sm"><ArrowLeft size={16} /> Ganti siswa</Link>}
            </div>
            <div className="grid items-start gap-5 pb-28 lg:grid-cols-[minmax(0,1fr)_320px] lg:pb-0">
                {!review ? (
                    <section>
                        <div className="mb-4 flex items-center justify-between">
                            <ResponsiveSelect
                                label="Tahun tagihan"
                                className="w-28 font-semibold"
                                value={year}
                                onValueChange={(nextValue) => setYear(Number(nextValue))}
                                options={Array.from({ length: 81 }, (_, i) => ({ value: 2020 + i, label: String(2020 + i) }))}
                            />
                            <Button variant="outline" disabled={!available.length} onClick={() => add(available)}>Pilih semua bulan</Button>
                        </div>
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
                            {months.map((item) => {
                                const chosen = selected(item);
                                const paid = balance(item) === 0;
                                const partial = billMap.get(key(item))?.paid_amount;
                                return (
                                    <button key={key(item)} disabled={paid} aria-pressed={chosen}
                                        onClick={() => chosen ? remove(item) : add([item])}
                                        className={cn('rounded-xl border bg-white p-3 text-left shadow-sm sm:p-4',
                                            chosen ? 'border-court bg-sky-50 ring-1 ring-court' : 'border-slate-200 hover:border-court',
                                            paid && 'border-emerald-200 bg-emerald-50 text-emerald-800')}>
                                        <span className="flex items-center justify-between font-semibold">
                                            {monthNameId(item.month)}
                                            {chosen || paid ? <Check size={17} /> : <Plus size={17} />}
                                        </span>
                                        <span className="mt-4 block text-xs">{paid ? 'Lunas' : partial ? 'Sisa cicilan' : 'Belum bayar'}</span>
                                        <span className="text-sm font-semibold tabular-nums">{formatRupiah(balance(item))}</span>
                                    </button>
                                );
                            })}
                        </div>
                        <p className="mt-3 text-sm text-slate-600">Bulan tanpa tagihan tercatat memakai tarif standar {formatRupiah(defaultMonthlyFee)}.</p>
                    </section>
                ) : (
                    <fieldset disabled={busy} className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 text-sm">
                        <h2 className="text-lg font-semibold">Detail pembayaran</h2>
                        <div>
                            <p className="mb-2 font-medium">Metode pembayaran</p>
                            <div className="flex flex-wrap gap-2">
                                {['Tunai', 'Transfer'].map((name) => (
                                    <Button key={name} variant={method === name ? 'default' : 'outline'} aria-pressed={method === name}
                                        onClick={() => setMethod(name)}>{name}</Button>
                                ))}
                            </div>
                        </div>
                        <label className="block">Tanggal pembayaran
                            <Input className="mt-2" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
                        </label>
                        <label className="block">Catatan (opsional)
                            <Input className="mt-2" maxLength={255} value={notes} onChange={(event) => setNotes(event.target.value)} />
                        </label>
                        <p className="text-slate-600">Pastikan dana sudah diterima sebelum mencatat pembayaran.</p>
                    </fieldset>
                )}
                <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:sticky lg:top-4">
                    <h2 className="flex items-center gap-2 font-semibold"><ShoppingCart size={18} /> Keranjang ({cart.length})</h2>
                    {!cart.length && <p className="mt-4 text-sm text-slate-500">Pilih bulan untuk menambahkan tagihan.</p>}
                    <div className="mt-3 divide-y lg:max-h-[48vh] lg:overflow-y-auto">
                        {cart.map((item) => (
                            <div key={key(item)} className="py-3 text-sm">
                                <div className="flex items-center justify-between font-medium">
                                    {periodName(item)}
                                    <button disabled={busy} aria-label={`Hapus ${periodName(item)}`} className="p-2" onClick={() => remove(item)}><X size={16} /></button>
                                </div>
                                {review ? <p>{formatRupiah(item.amount)}</p> : (
                                    <div className="flex items-center gap-2">
                                        Rp <Input aria-label={`Nominal ${periodName(item)}`} inputMode="numeric" value={item.amount || ''}
                                            onChange={(event) => {
                                                const amount = Number(event.target.value.replace(/\D/g, ''));
                                                setCart(cart.map((row) => key(row) === key(item) ? { ...row, amount } : row));
                                            }} />
                                    </div>
                                )}
                                {(item.amount < 1 || item.amount > balance(item)) && <p className="text-red-700">Isi Rp1 hingga {formatRupiah(balance(item))}.</p>}
                            </div>
                        ))}
                    </div>
                    {error && <p role="alert" className="my-3 text-sm text-red-700">{error}</p>}
                    <div className={cn('border-t bg-white pt-4 lg:mt-3',
                        !review && 'fixed inset-x-0 bottom-0 z-20 p-4 lg:static lg:px-0 lg:pb-0')}>
                        <div className="mb-3 flex justify-between font-bold"><span>Total</span>{formatRupiah(total)}</div>
                        <Button key={review ? 'confirm' : 'checkout'} variant="accent" className="w-full" disabled={invalid || busy || (review && !date)}
                            onClick={() => review ? submit() : changeStep(true)}>
                            {busy ? 'Menyimpan…' : review ? 'Konfirmasi pembayaran' : 'Checkout'}
                        </Button>
                    </div>
                </section>
            </div>
        </AppLayout>
    );
}

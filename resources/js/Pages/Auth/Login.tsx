import { clubName } from '@/lib/club';
import React from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import ClubLogo from '@/components/ClubLogo';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function Login() {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/login');
    };

    return (
        <main className="grid min-h-dvh bg-white lg:grid-cols-2">
            <Head title="Masuk · Operasional Klub" />
            <div className="relative isolate flex min-h-48 items-center justify-center overflow-hidden bg-primary py-8 text-white lg:min-h-screen">
                <svg aria-hidden="true" viewBox="0 0 700 880" preserveAspectRatio="xMidYMid slice"
                    className="absolute inset-0 -z-10 size-full text-skyline/25" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M38 0v880M662 0v880M38 440h624" />
                    <circle cx="350" cy="440" r="95" />
                    <path d="M80 0v48a270 270 0 0 0 540 0V0M80 880v-48a270 270 0 0 1 540 0v48" />
                    <path d="M270 0v155h160V0M270 880V725h160v155" />
                    <circle cx="350" cy="155" r="61" />
                    <circle cx="350" cy="725" r="61" />
                </svg>
                <ClubLogo className="size-36 lg:size-72 xl:size-80" />
                <div className="absolute inset-x-0 bottom-0 flex h-1.5 lg:inset-y-0 lg:left-auto lg:h-auto lg:w-1.5 lg:flex-col">
                    <div className="flex-1 bg-skyline" /><div className="flex-[2] bg-accent" />
                </div>
            </div>
            <div className="flex items-center justify-center px-6 py-9 sm:px-12">
                <div className="w-full max-w-sm">
                    <p className="mb-2 font-bold text-court">{clubName}</p>
                    <h1 className="text-3xl font-extrabold tracking-tight">Operasional Klub</h1>
                    <p className="mb-7 mt-2 text-sm text-slate-600">Masuk dengan akun admin atau pelatih untuk mengelola kegiatan klub.</p>
                    <form onSubmit={submit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="email">Email</Label>
                            <Input
                                id="email"
                                type="email"
                                autoComplete="email"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                placeholder="nama@mbd.my.id"
                                required
                            />
                            {errors.email && (
                                <p className="text-xs font-medium text-red-700">{errors.email}</p>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="password">Kata Sandi</Label>
                            <Input
                                id="password"
                                type="password"
                                autoComplete="current-password"
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                required
                            />
                            {errors.password && (
                                <p className="text-xs font-medium text-red-700">{errors.password}</p>
                            )}
                        </div>

                        <label className="flex items-center gap-2 text-sm text-slate-700">
                            <input
                                type="checkbox"
                                checked={data.remember}
                                onChange={(e) => setData('remember', e.target.checked)}
                                className="h-4 w-4 rounded border-slate-300 text-court focus:ring-ring"
                            />
                            <span>Ingat saya</span>
                        </label>

                        <Button type="submit" variant="accent" className="w-full" disabled={processing}>
                            {processing ? 'Memproses...' : 'Masuk'}
                        </Button>
                    </form>
                    <div className="mt-6 border-t pt-5 text-center">
                        <Link
                            href="/jadwal"
                            className="text-sm font-medium text-court underline-offset-4 hover:underline"
                        >
                            Lihat jadwal latihan tanpa masuk
                        </Link>
                    </div>
                </div>
            </div>
        </main>
    );
}

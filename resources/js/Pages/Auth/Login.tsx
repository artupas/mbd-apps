import React from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF9F6] px-4 py-12">
            <Head title="Masuk" />

            <div className="w-full max-w-md space-y-6">
                <div className="text-center">
                    <h1 className="text-2xl font-bold tracking-tight text-[#14213D]">MBD Basket</h1>
                    <p className="mt-1 text-sm text-slate-600">
                        Masuk untuk mengelola siswa, absensi, jadwal, atau pembayaran SPP.
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Masuk Akun Internal</CardTitle>
                        <CardDescription>Gunakan email dan kata sandi admin atau pelatih.</CardDescription>
                    </CardHeader>
                    <CardContent>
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
                                    className="h-4 w-4 rounded border-slate-300 text-[#C2410C] focus:ring-[#C2410C]"
                                />
                                <span>Ingat saya</span>
                            </label>

                            <Button type="submit" variant="accent" className="w-full" disabled={processing}>
                                {processing ? 'Memproses...' : 'Masuk'}
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                <div className="text-center">
                    <Link
                        href="/jadwal"
                        className="text-sm font-medium text-[#C2410C] underline-offset-4 hover:underline"
                    >
                        Buka Jadwal Latihan Orang Tua (Tanpa Login)
                    </Link>
                </div>
            </div>
        </div>
    );
}

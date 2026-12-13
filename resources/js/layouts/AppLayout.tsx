import { clubName } from '@/lib/club';
import ClubLogo from '@/components/ClubLogo';
import React, { useEffect, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import {
    ChartColumn,
    CalendarDays,
    CheckSquare,
    ShoppingCart,
    ExternalLink,
    LayoutDashboard,
    LogOut,
    Menu,
    ShieldCheck,
    Users,
    UserCheck,
    X,
} from 'lucide-react';
import { SharedProps } from '@/types';
import { cn } from '@/lib/utils';

interface AppLayoutProps {
    title: string;
    subtitle?: string;
    actions?: React.ReactNode;
    children: React.ReactNode;
}

interface NavItem {
    label: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
    matchPrefix: string;
    adminOnly?: boolean;
}

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
    {
        title: 'Operasional',
        items: [
            { label: 'Dasbor Klub', href: '/dashboard', icon: LayoutDashboard, matchPrefix: '/dashboard' },
            { label: 'Absensi Harian', href: '/attendance', icon: CheckSquare, matchPrefix: '/attendance' },
            { label: 'Rekap Absensi', href: '/rekap-absensi', icon: ChartColumn, matchPrefix: '/rekap-absensi' },
            { label: 'Jadwal Latihan', href: '/schedules', icon: CalendarDays, matchPrefix: '/schedules' },
            { label: 'Data Siswa', href: '/students', icon: Users, matchPrefix: '/students' },
        ],
    },
    {
        title: 'Administrasi',
        items: [
            { label: 'Bayar SPP', href: '/bayar-spp', icon: ShoppingCart, matchPrefix: '/bayar-spp', adminOnly: true },
            { label: 'Kelompok Umur', href: '/age-groups', icon: ShieldCheck, matchPrefix: '/age-groups', adminOnly: true },
            { label: 'Pelatih', href: '/coaches', icon: UserCheck, matchPrefix: '/coaches', adminOnly: true },
        ],
    },
];

export default function AppLayout({ title, subtitle, actions, children }: AppLayoutProps) {
    const { auth, flash } = usePage<SharedProps>().props;
    const currentUrl = usePage().url;
    const path = currentUrl.split('?')[0];
    const showShortcuts = !path.startsWith('/bayar-spp/') && path !== '/students/create';
    const [mobileOpen, setMobileOpen] = useState(false);

    const user = auth.user;
    const isAdmin = user?.role === 'admin';

    useEffect(() => {
        if (!mobileOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setMobileOpen(false);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [mobileOpen]);

    const handleLogout = () => {
        router.post('/logout');
    };

    const renderNavContent = (onNavigate?: () => void) => (
        <div className="flex h-full flex-col justify-between">
            <div className="space-y-6">
                <div className="club-banner flex items-center justify-between px-4 py-4 text-white">
                    <Link href="/dashboard" onClick={onNavigate} className="flex items-center gap-3">
                        <ClubLogo className="size-14" />
                        <div>
                            <p className="text-sm font-extrabold leading-tight tracking-tight">{clubName}</p>
                            <p className="mt-1 text-xs text-sky-100">Operasional Klub</p>
                        </div>
                    </Link>
                    {onNavigate && (
                        <button
                            type="button"
                            onClick={onNavigate}
                            aria-label="Tutup menu navigasi"
                            className="rounded-md p-2 text-white hover:bg-white/10 lg:hidden"
                        >
                            <X className="h-5 w-5" aria-hidden="true" />
                        </button>
                    )}
                </div>

                <nav aria-label="Menu utama" className="space-y-5 px-3">
                    {NAV_GROUPS.map((group) => {
                        const visibleItems = group.items.filter((item) => !item.adminOnly || isAdmin);
                        if (visibleItems.length === 0) return null;

                        return (
                            <div key={group.title} className="space-y-1.5">
                                <p className="px-3 text-xs font-semibold text-slate-500">{group.title}</p>
                                <ul className="space-y-1">
                                    {visibleItems.map((item) => {
                                        const active = currentUrl.startsWith(item.matchPrefix);
                                        const Icon = item.icon;
                                        return (
                                            <li key={item.href}>
                                                <Link
                                                    href={item.href}
                                                    onClick={onNavigate}
                                                    className={cn(
                                                        'flex min-h-[44px] items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                                                        active
                                                            ? 'bg-primary text-white shadow-[inset_3px_0_0_var(--color-skyline)]'
                                                            : 'text-primary hover:bg-slate-100',
                                                    )}
                                                >
                                                    <Icon
                                                        className={cn(
                                                            'h-4 w-4 shrink-0',
                                                            active ? 'text-skyline' : 'text-slate-500',
                                                        )}
                                                        aria-hidden="true"
                                                    />
                                                    <span>{item.label}</span>
                                                </Link>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        );
                    })}

                    <div className="space-y-1.5 border-t border-slate-200 pt-4">
                        <p className="px-3 text-xs font-semibold text-slate-500">Tautan Orang Tua</p>
                        <a
                            href="/jadwal"
                            target="_blank"
                            rel="noreferrer"
                            className="flex min-h-[44px] items-center justify-between rounded-md px-3 py-2 text-sm font-medium text-court hover:bg-accent/10"
                        >
                            <span>Jadwal Latihan Publik</span>
                            <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                        </a>
                    </div>
                </nav>
            </div>

            <div className="border-t border-slate-200 p-4">
                <div className="mb-3">
                    <p className="truncate text-sm font-semibold text-primary">{user?.name}</p>
                    <p className="text-xs text-slate-600">
                        {user?.role === 'admin' ? 'Admin' : 'Pelatih'}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={handleLogout}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-primary hover:bg-slate-50"
                >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>Keluar</span>
                </button>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-background text-primary [--mobile-nav-height:calc(4rem+1px+env(safe-area-inset-bottom))]">
            {/* Mobile top bar */}
            <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
                <button
                    type="button"
                    onClick={() => setMobileOpen(true)}
                    aria-label="Buka menu navigasi"
                    aria-expanded={mobileOpen}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-slate-200 text-primary hover:bg-slate-50"
                >
                    <Menu className="h-5 w-5" aria-hidden="true" />
                </button>
                <Link href="/dashboard" className="flex items-center gap-2 text-sm font-bold"><ClubLogo className="size-10" /> MBD</Link>
                <span className="text-xs font-medium text-slate-600">
                    {user?.role === 'admin' ? 'Admin' : 'Pelatih'}
                </span>
            </header>

            {showShortcuts && (
                <nav aria-label="Akses cepat" className="fixed inset-x-0 bottom-0 z-30 flex border-t bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-3px_16px_#032b510d] lg:hidden">
                    {[
                        { href: '/dashboard', label: 'Dasbor', icon: LayoutDashboard },
                        { href: '/attendance', label: 'Absensi', icon: CheckSquare },
                        { href: '/schedules', label: 'Jadwal', icon: CalendarDays },
                        { href: '/students', label: 'Siswa', icon: Users },
                    ].map(({ href, label, icon: Icon }) => (
                        <Link key={href} href={href} aria-current={path.startsWith(href) ? 'page' : undefined}
                            className="flex min-h-16 flex-1 flex-col items-center justify-center gap-1 border-t-2 border-transparent text-xs font-semibold text-slate-600 aria-[current=page]:border-court aria-[current=page]:bg-sky-50 aria-[current=page]:text-court">
                            <Icon size={20} />{label}
                        </Link>
                    ))}
                    <button type="button" onClick={() => setMobileOpen(true)}
                        className="flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-semibold text-slate-600">
                        <Menu size={20} />Menu
                    </button>
                </nav>
            )}

            {/* Mobile drawer */}
            {mobileOpen && (
                <div className="fixed inset-0 z-50 flex lg:hidden">
                    <div
                        className="fixed inset-0 bg-primary/50"
                        onClick={() => setMobileOpen(false)}
                        aria-hidden="true"
                    />
                    <aside className="relative z-10 w-72 max-w-[85vw] overflow-y-auto bg-white shadow-xl">
                        {renderNavContent(() => setMobileOpen(false))}
                    </aside>
                </div>
            )}

            <div className="mx-auto flex min-h-screen max-w-[1440px]">
                {/* Desktop sidebar */}
                <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
                    <div className="sticky top-0 h-screen overflow-y-auto">
                        {renderNavContent()}
                    </div>
                </aside>

                {/* Main content */}
                <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
                    <div className="mb-6 flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight text-primary">{title}</h1>
                            {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}
                        </div>
                        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
                    </div>

                    {flash?.success && (
                        <div
                            role="status"
                            className="mb-5 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
                        >
                            {flash.success}
                        </div>
                    )}

                    {flash?.error && (
                        <div
                            role="alert"
                            className="mb-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-900"
                        >
                            {flash.error}
                        </div>
                    )}

                    {children}
                    {showShortcuts && <div aria-hidden className="h-[var(--mobile-nav-height)] lg:hidden" />}
                </main>
            </div>
        </div>
    );
}

import { useRef, useState, useSyncExternalStore } from 'react';
import * as Select from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

type Option = { value: string | number; label: string };

interface ResponsiveSelectProps {
    id?: string;
    label: string;
    value: string | number;
    options: Option[];
    onValueChange: (value: string) => void;
    disabled?: boolean;
    required?: boolean;
    className?: string;
}

const mobileQuery = '(max-width: 47.999rem)';

function subscribe(listener: () => void) {
    const media = window.matchMedia(mobileQuery);
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
}

export function ResponsiveSelect({
    id, label, value, options, onValueChange, disabled, required, className,
}: ResponsiveSelectProps) {
    const mobile = useSyncExternalStore(subscribe, () => window.matchMedia(mobileQuery).matches, () => false);
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const trigger = useRef<HTMLButtonElement>(null);
    const selected = options.find((option) => String(option.value) === String(value));
    const triggerProps = {
        id,
        ref: trigger,
        disabled: disabled || !options.length,
        'aria-label': mobile && selected ? label + ', ' + selected.label : label,
        className: cn(
            'flex min-h-11 w-full min-w-0 max-w-full items-center justify-between gap-2 rounded-md border border-input bg-white px-3 py-2 text-left text-sm font-normal text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:bg-slate-100 disabled:opacity-70 md:min-h-10',
            className,
        ),
    };
    const display = (
        <>
            <span className="truncate">{selected?.label ?? (options.length ? 'Pilih...' : 'Tidak ada pilihan')}</span>
            <ChevronDown className="size-4 shrink-0 text-slate-500" aria-hidden />
        </>
    );

    function changeOpen(next: boolean) {
        setOpen(next);
        setQuery('');
    }

    const filtered = options.filter(({ label }) => label.toLowerCase().includes(query.trim().toLowerCase()));

    return (
        <>
            {required && (
                <select
                    required
                    aria-hidden
                    tabIndex={-1}
                    disabled={disabled}
                    className="sr-only"
                    value={selected?.value ?? ''}
                    onChange={(event) => onValueChange(event.target.value)}
                    onInvalid={() => trigger.current?.focus()}
                >
                    <option value="">Pilih {label}</option>
                    {selected && selected.value !== '' && <option value={selected.value}>{selected.label}</option>}
                </select>
            )}
            {mobile ? (
                <Dialog open={open} onOpenChange={changeOpen}>
                    <DialogTrigger {...triggerProps}>{display}</DialogTrigger>
                    <DialogContent
                        aria-describedby={undefined}
                        className="bottom-0 top-auto flex max-h-[80dvh] w-full translate-y-0 flex-col gap-3 overflow-hidden rounded-b-none rounded-t-2xl p-4 pb-[max(1rem,env(safe-area-inset-bottom))] [&>button]:right-2 [&>button]:top-3 [&>button]:p-3.5"
                        onOpenAutoFocus={(event) => {
                            const active = (event.currentTarget as HTMLElement).querySelector<HTMLElement>('[aria-pressed="true"]');
                            if (active) {
                                event.preventDefault();
                                active.focus();
                                active.scrollIntoView({ block: 'nearest' });
                            }
                        }}
                    >
                        <DialogTitle className="py-2 pr-10">{label}</DialogTitle>
                        {options.length > 10 && (
                            <Input type="search" className="text-base" placeholder="Cari pilihan..." aria-label="Cari pilihan"
                                value={query} onChange={(event) => setQuery(event.target.value)} />
                        )}
                        <div className="min-h-0 overflow-y-auto overscroll-contain">
                            {filtered.map((option) => (
                                <button
                                    key={option.value}
                                    type="button"
                                    aria-pressed={option === selected}
                                    className="flex min-h-12 w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset aria-pressed:bg-background aria-pressed:font-semibold"
                                    onClick={() => {
                                        changeOpen(false);
                                        if (option !== selected) {
                                            onValueChange(String(option.value));
                                        }
                                    }}
                                >
                                    <span className="wrap-anywhere">{option.label}</span>
                                    {option === selected && <Check className="size-5 shrink-0 text-court" aria-hidden />}
                                </button>
                            ))}
                            {!filtered.length && <p role="status" className="p-3 text-sm text-muted-foreground">Pilihan tidak ditemukan.</p>}
                        </div>
                    </DialogContent>
                </Dialog>
            ) : (
                <Select.Root value={selected ? 'v:' + selected.value : ''} onValueChange={(key) => onValueChange(key.slice(2))}>
                    <Select.Trigger {...triggerProps}>{display}</Select.Trigger>
                    <Select.Portal>
                        <Select.Content position="popper" sideOffset={4} collisionPadding={8}
                            className="z-50 max-h-[min(20rem,var(--radix-select-content-available-height))] w-[var(--radix-select-trigger-width)] overflow-hidden rounded-md border bg-white shadow-lg">
                            <Select.Viewport className="p-1">
                                {options.map((option) => (
                                    <Select.Item key={option.value} value={'v:' + option.value} textValue={option.label}
                                        className="flex min-h-10 cursor-pointer items-center justify-between gap-2 rounded px-2 py-2 text-sm wrap-anywhere text-primary outline-none data-highlighted:bg-background data-[state=checked]:font-semibold">
                                        <Select.ItemText>{option.label}</Select.ItemText>
                                        <Select.ItemIndicator><Check className="size-4 text-court" /></Select.ItemIndicator>
                                    </Select.Item>
                                ))}
                            </Select.Viewport>
                        </Select.Content>
                    </Select.Portal>
                </Select.Root>
            )}
        </>
    );
}

import { useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { Button } from './button';
import { Input } from './input';
import { Table, TableBody, TableCell, TableRow } from './table';

const pageSize = 10;

type DataTableProps<T> = {
    rows: T[];
    header: ReactNode;
    children: (row: T, rowNumber: number) => ReactNode;
    searchText?: (row: T) => string;
    label: string;
    mobileCards?: boolean;
};

export function DataTable<T>({ rows, header, children, searchText, label, mobileCards }: DataTableProps<T>) {
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const query = search.trim().toLowerCase();
    const matches = query && searchText
        ? rows.filter((row) => searchText(row).toLowerCase().includes(query))
        : rows;
    const pages = Math.max(1, Math.ceil(matches.length / pageSize));
    const current = Math.min(page, pages);
    const start = (current - 1) * pageSize;
    const end = Math.min(start + pageSize, matches.length);

    return (
        <div className="min-w-0">
            {searchText && (
                <div className="relative m-4 max-w-sm">
                    <Search aria-hidden className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                    <Input
                        type="search"
                        className="pl-9"
                        placeholder={`Cari ${label}…`}
                        aria-label={`Cari ${label}`}
                        value={search}
                        onChange={(event) => {
                            setSearch(event.target.value);
                            setPage(1);
                        }}
                    />
                </div>
            )}
            <Table aria-label={label} className={mobileCards ? 'mobile-cards' : undefined}>
                {header}
                <TableBody>
                    {matches.slice(start, end).map((row, index) => children(row, start + index + 1))}
                    {!matches.length && (
                        <TableRow>
                            <TableCell colSpan={100} className="py-8 text-center text-slate-500">
                                Tidak ada hasil yang cocok.
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>
            <nav aria-label={`Halaman ${label}`} className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-sm text-slate-600">
                <span aria-live="polite">{matches.length ? start + 1 : 0}–{end} dari {matches.length} data</span>
                {pages > 1 && (
                    <div className="flex items-center gap-3">
                        <Button type="button" variant="outline" size="icon" aria-label="Halaman sebelumnya"
                            disabled={current === 1} onClick={() => setPage(current - 1)}>
                            <ChevronLeft className="size-4" />
                        </Button>
                        <span className="tabular-nums">{current} / {pages}</span>
                        <Button type="button" variant="outline" size="icon" aria-label="Halaman berikutnya"
                            disabled={current === pages} onClick={() => setPage(current + 1)}>
                            <ChevronRight className="size-4" />
                        </Button>
                    </div>
                )}
            </nav>
        </div>
    );
}

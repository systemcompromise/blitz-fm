// Tabel dengan sorting & pagination server-side; di HP tampil sebagai daftar kartu.
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, ChevronsUpDown } from 'lucide-react';
import { Button, ErrorBox, Select, Spinner, formatNumber } from './ui.jsx';

function SortHeader({ column, sort, order, onSort }) {
  if (!column.sortKey) return column.header;
  const active = sort === column.sortKey;
  const Icon = !active ? ChevronsUpDown : order === 'asc' ? ChevronUp : ChevronDown;
  return (
    <button type="button" className="inline-flex cursor-pointer items-center gap-1 font-semibold hover:text-ink" onClick={() => onSort(column.sortKey)}>
      {column.header}
      <Icon className={`size-3.5 ${active ? 'text-brand-600' : 'text-slate-400'}`} aria-hidden="true" />
    </button>
  );
}

// Kolom aksi menempel di kanan supaya tetap terlihat saat tabel digeser.
const STICKY = 'sticky right-0 shadow-[-6px_0_6px_-6px_rgb(0_0_0/0.15)]';

export default function DataTable({ columns, rows, loading, error, onRetry, sort, order, onSort, actions, empty = 'Belum ada data.' }) {
  const titleColumn = columns.find((c) => c.primary) ?? columns[0];
  const others = columns.filter((c) => c !== titleColumn);

  if (error) return <div className="p-4"><ErrorBox error={error} onRetry={onRetry} /></div>;
  if (!rows) return <div className="flex justify-center p-10"><Spinner /></div>;
  if (!rows.length) return <p className="p-10 text-center text-sm text-muted">{loading ? 'Memuat…' : empty}</p>;

  return (
    <div className={`transition-opacity ${loading ? 'opacity-50' : ''}`} aria-busy={loading}>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-left text-muted">
            <tr>
              {columns.map((c) => (
                <th key={c.key} scope="col" className="px-2.5 py-2.5 font-semibold whitespace-nowrap" aria-sort={sort === c.sortKey && c.sortKey ? (order === 'asc' ? 'ascending' : 'descending') : undefined}>
                  <SortHeader column={c} sort={sort} order={order} onSort={onSort} />
                </th>
              ))}
              {actions && <th scope="col" className={`bg-slate-50 px-3 py-2.5 text-right font-semibold ${STICKY}`}>Aksi</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr key={row._id} className="group hover:bg-slate-50">
                {columns.map((c) => (
                  <td key={c.key} className={`px-2.5 py-2.5 align-middle ${c.className ?? ''}`}>
                    {c.render(row)}
                  </td>
                ))}
                {actions && (
                  <td className={`bg-white px-1.5 py-1.5 text-right whitespace-nowrap group-hover:bg-slate-50 ${STICKY}`}>
                    <div className="inline-flex gap-0.5">{actions(row)}</div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-slate-100 md:hidden">
        {rows.map((row) => (
          <li key={row._id} className="p-4">
            <div className="text-sm font-semibold">{titleColumn.render(row)}</div>
            <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm">
              {others.map((c) => (
                <div key={c.key} className="min-w-0">
                  <dt className="text-xs text-muted">{c.header}</dt>
                  <dd className="break-words">{c.render(row)}</dd>
                </div>
              ))}
            </dl>
            {actions && <div className="mt-3 flex justify-end gap-1 border-t border-slate-100 pt-2">{actions(row)}</div>}
          </li>
        ))}
      </ul>
    </div>
  );
}

const PAGE_SIZES = [10, 25, 50, 100].map((n) => ({ value: String(n), label: `${n} / halaman` }));

export function Pagination({ result, onPage, onLimit }) {
  if (!result) return null;
  const { page, pages, total, limit } = result;
  const from = total ? (page - 1) * limit + 1 : 0;
  const to = Math.min(page * limit, total);
  return (
    <div className="flex flex-col gap-3 border-t border-slate-200 p-3 text-sm sm:flex-row sm:items-center sm:justify-between">
      <span className="text-muted">
        {formatNumber(from)}–{formatNumber(to)} dari {formatNumber(total)} data
      </span>
      <div className="flex items-center justify-between gap-2">
        <div className="w-36">
          <Select value={String(limit)} onChange={onLimit} options={PAGE_SIZES} aria-label="Jumlah data per halaman" />
        </div>
        <div className="flex items-center gap-1">
          <Button size="sm" icon={ChevronLeft} aria-label="Halaman sebelumnya" disabled={page <= 1} onClick={() => onPage(page - 1)} />
          <span className="px-1 whitespace-nowrap">
            {page} / {pages}
          </span>
          <Button size="sm" icon={ChevronRight} aria-label="Halaman berikutnya" disabled={page >= pages} onClick={() => onPage(page + 1)} />
        </div>
      </div>
    </div>
  );
}

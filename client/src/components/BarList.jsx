// Grafik batang horizontal: satu seri = satu warna, angka di ujung batang, tooltip saat hover/fokus.
import { formatNumber } from './ui.jsx';

const MAX_BARS = 8;
const EMPTY_LABEL = 'Tidak diisi';

function foldTail(data) {
  if (data.length <= MAX_BARS + 1) return data;
  const rest = data.slice(MAX_BARS);
  return [...data.slice(0, MAX_BARS), { label: `Lainnya (${rest.length})`, value: rest.reduce((sum, r) => sum + r.value, 0), folded: true }];
}

export default function BarList({ title, data, unit = '', showShare, selected, onSelect, loading, format = formatNumber, valueSpace = '3.5rem' }) {
  const rows = foldTail(data ?? []);
  const max = Math.max(1, ...rows.map((r) => r.value));
  const total = (data ?? []).reduce((sum, r) => sum + r.value, 0);

  return (
    <figure className="card min-w-0 p-4">
      <figcaption className="mb-2 text-sm font-semibold">{title}</figcaption>
      {!rows.length ? (
        <p className="py-8 text-center text-sm text-muted">{loading ? 'Memuat…' : 'Tidak ada data.'}</p>
      ) : (
        <ul className={`transition-opacity ${loading ? 'opacity-50' : ''}`}>
          {rows.map((row) => {
            const clickable = Boolean(onSelect) && !row.folded && row.label !== EMPTY_LABEL;
            const pressed = clickable && selected?.toUpperCase() === row.label;
            const Tag = clickable ? 'button' : 'div';
            const share = showShare && total ? ` (${Math.round((row.value / total) * 100)}%)` : '';
            return (
              <li key={row.label}>
                <Tag
                  {...(clickable
                    ? { type: 'button', 'aria-pressed': pressed, onClick: () => onSelect(pressed ? '' : row.label) }
                    : { tabIndex: 0 })}
                  aria-label={`${row.label}: ${format(row.value)} ${unit}${share}`}
                  className={`group relative grid w-full grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-center gap-2 rounded px-1 py-1 text-left outline-none hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-brand-500 ${
                    clickable ? 'cursor-pointer' : ''
                  } ${pressed ? 'bg-brand-50' : ''}`}
                >
                  <span className={`truncate text-sm ${pressed ? 'font-semibold' : 'text-slate-700'}`}>{row.label}</span>
                  <span className="flex items-center gap-1.5">
                    <span
                      className="h-4 shrink-0 rounded-r-[4px] bg-brand-500 group-hover:brightness-110"
                      style={{ width: `calc((100% - ${valueSpace}) * ${row.value / max})`, minWidth: row.value ? 2 : 0 }}
                    />
                    <span className="text-xs whitespace-nowrap">{format(row.value)}</span>
                  </span>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-7 right-0 z-10 hidden max-w-full truncate rounded-md bg-slate-900 px-2 py-1 text-xs whitespace-nowrap text-white shadow group-hover:block group-focus-visible:block"
                  >
                    <strong>
                      {format(row.value)} {unit}
                      {share}
                    </strong>{' '}
                    · {row.label}
                  </span>
                </Tag>
              </li>
            );
          })}
        </ul>
      )}
    </figure>
  );
}

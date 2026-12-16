// Ringkasan riwayat sparepart satu plat, tampil begitu Nomor Polisi dipilih.
import { History } from 'lucide-react';
import { formatRupiah, formatTanggal, plateKey } from '@fm/shared';
import { useDebounce, useFetch } from '../hooks/index.js';

export default function UnitHistory({ plate, compact }) {
  const key = plateKey(plate);
  const debounced = useDebounce(key, 500);
  const { data, settled } = useFetch(debounced.length >= 4 ? '/units/info' : null, { plat: debounced });
  if (!settled || debounced !== key || !data) return null;
  const { count, total, rows } = data.sparepart;

  if (!count) return compact ? null : <p className="mt-2 text-xs text-muted">Belum ada riwayat sparepart untuk plat ini.</p>;

  // Tab baru supaya isian form yang sedang dikerjakan tidak hilang.
  const link = (
    <a className="font-medium text-brand-600 hover:underline" href={`/?cek=${debounced}`} target="_blank" rel="noreferrer">
      Lihat lengkap
    </a>
  );
  const summary = (
    <p className="flex flex-wrap items-center gap-x-1.5">
      <History className="size-4 shrink-0 text-brand-600" aria-hidden="true" />
      <span className="font-medium">Riwayat sparepart:</span> Rp {formatRupiah(total)} · {count} item · {link}
    </p>
  );
  if (compact) return <div className="mt-1 text-xs">{summary}</div>;

  return (
    <div className="mt-2 rounded-lg border border-brand-100 bg-brand-50 p-3 text-sm">
      {summary}
      <ul className="mt-1.5 space-y-0.5 text-xs text-slate-700">
        {rows.slice(0, 3).map((row, index) => (
          <li key={index}>
            {formatTanggal(row.tanggal)} · {row.nama} {row.qty > 1 ? `x${row.qty}` : ''} · Rp {formatRupiah(row.biaya)}
          </li>
        ))}
      </ul>
    </div>
  );
}

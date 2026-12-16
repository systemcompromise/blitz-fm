// Pilih komponen dari daftar harga sparepart, atau ketik sendiri.
import { useState } from 'react';
import { formatRupiah, sortPartsForUnit } from '@fm/shared';

const OTHER = '__lain__';

/** `onPick(part)` dipanggil dengan item daftar harga, atau null saat memilih "Lainnya"/kosong. */
export default function PartPicker({ parts = [], unit, kode, name, onPick, onName, label = 'Komponen', allowOther = true }) {
  const [other, setOther] = useState(false);
  const typed = !kode && (other || Boolean(name));
  const sorted = sortPartsForUnit(parts, unit);
  const categories = [...new Set(sorted.map((p) => p.kategori || 'Lain-lain'))];

  return (
    <>
      <select
        className="control"
        aria-label={label}
        value={kode || (typed ? OTHER : '')}
        onChange={(event) => {
          const value = event.target.value;
          setOther(value === OTHER);
          onPick(value === OTHER ? null : (parts.find((p) => p.kode === value) ?? null));
        }}
      >
        <option value="">– pilih sparepart –</option>
        {categories.map((category) => (
          <optgroup key={category} label={category}>
            {sorted
              .filter((p) => (p.kategori || 'Lain-lain') === category)
              .map((p) => (
                <option key={p.kode} value={p.kode}>
                  {p.nama} · Rp {formatRupiah(p.harga)}
                </option>
              ))}
          </optgroup>
        ))}
        {/* Kode yang sudah dihapus dari daftar tetap tampil pada data lama. */}
        {kode && !parts.some((p) => p.kode === kode) && <option value={kode}>{name || kode}</option>}
        {allowOther && <option value={OTHER}>Lainnya (ketik sendiri)</option>}
      </select>
      {typed && allowOther && (
        <input className="control mt-2" aria-label={`Nama ${label.toLowerCase()}`} placeholder="Nama komponen" value={name ?? ''} onChange={(e) => onName(e.target.value)} />
      )}
    </>
  );
}

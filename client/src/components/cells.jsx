// Sel tabel yang dipakai daftar form dan dashboard.
import { SUMBER_PUBLIK } from '@fm/shared';
import { shortList, unitValues } from '../lib/format.js';

/** Penanda dokumen yang dikirim lewat form publik. */
export function PublicBadge({ doc }) {
  if (doc.createdBy !== SUMBER_PUBLIK) return null;
  return <span className="ml-1.5 rounded-full border border-brand-100 bg-brand-50 px-1.5 py-0.5 align-middle text-[11px] font-medium text-brand-700">Publik</span>;
}

/** Plat nomor (maks. 2 baris) dengan brand/tipe di bawahnya. */
export function PlateCell({ doc }) {
  const plates = unitValues(doc, (u) => u.plat_no);
  const models = unitValues(doc, (u) => [u.unit_brand, u.unit_type].filter(Boolean).join(' '));
  if (!plates.length && !models.length) return '–';
  return (
    <>
      {plates.slice(0, 2).map((plate) => (
        <span key={plate} className="block whitespace-nowrap">
          {plate}
        </span>
      ))}
      {plates.length > 2 && <span className="block text-xs text-muted">+{plates.length - 2} unit lain</span>}
      {models.length > 0 && <span className="block text-xs text-muted">{shortList(models, 1)}</span>}
    </>
  );
}

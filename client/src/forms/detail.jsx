// Komponen tampilan detail (hanya baca).
import { Section } from '../components/ui.jsx';
import { UNIT_GROUPS } from './unit.jsx';
import { UNIT_FIELDS } from '@fm/shared';

const LABELS = Object.fromEntries(UNIT_FIELDS.map((f) => [f.field, f.label]));

export function InfoList({ items, className = 'sm:grid-cols-2 lg:grid-cols-3' }) {
  return (
    <dl className={`grid gap-x-4 gap-y-3 ${className}`}>
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-xs text-muted">{label}</dt>
          <dd className="text-sm break-words whitespace-pre-line">{value || '–'}</dd>
        </div>
      ))}
    </dl>
  );
}

export function UnitDetail({ unit }) {
  if (!unit) {
    return (
      <Section title="Unit">
        <p className="text-sm text-muted">Belum ada unit yang dipilih.</p>
      </Section>
    );
  }
  const fields = ['plat_no', ...UNIT_GROUPS.flatMap((g) => g.fields)];
  return (
    <Section title="Unit">
      <InfoList items={fields.map((f) => [LABELS[f], unit[f]])} />
    </Section>
  );
}

export function SimpleTable({ head, rows, empty = 'Tidak ada data.' }) {
  if (!rows.length) return <p className="text-sm text-muted">{empty}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-max text-sm">
        <thead className="border-b border-slate-200 text-left text-xs text-muted">
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="py-2 pr-4 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((cells, i) => (
            <tr key={i}>
              {cells.map((cell, j) => (
                <td key={j} className="max-w-72 py-2 pr-4 align-top break-words">
                  {cell || '–'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

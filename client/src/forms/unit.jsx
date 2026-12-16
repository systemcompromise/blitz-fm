// Bagian data unit yang dipakai ketiga form.
import { ChevronDown, Info } from 'lucide-react';
import { useId, useState } from 'react';
import { UNIT_FIELDS, plateKey } from '@fm/shared';
import NopolAutocomplete from '../components/NopolAutocomplete.jsx';
import UnitHistory from '../components/UnitHistory.jsx';
import { Button, Field, Section, TextInput } from '../components/ui.jsx';
import { useFetch } from '../hooks/index.js';

const LABELS = Object.fromEntries(UNIT_FIELDS.map((f) => [f.field, f.label]));

/** Salin field yang relevan dari master unit ke dokumen. */
export const snapshotUnit = (unit) => Object.fromEntries(UNIT_FIELDS.map((f) => [f.field, unit[f.field] ?? '']));

export const UNIT_GROUPS = [
  { title: 'Kendaraan', fields: ['unit_brand', 'unit_type', 'unit_colour', 'vin', 'no_motor', 'imei'] },
  { title: 'Rider & penugasan', fields: ['rider_name', 'no_telepon', 'area', 'category', 'project', 'status'] },
  { title: 'Baterai', fields: ['battery_type', 'voltage_v', 'capacity_ah', 'battery_id_1', 'battery_id_2'] },
];

function UnitFields({ unit, onField, openFirst, hidden = [] }) {
  const { data: facets } = useFetch('/units/facets');
  const suggestions = { area: facets?.areas, status: facets?.statuses, category: facets?.categories, unit_brand: facets?.brands };

  return (
    <div className="mt-3 space-y-2">
      {UNIT_GROUPS.map((group, index) => {
        const fields = group.fields.filter((f) => !hidden.includes(f));
        const filled = fields.filter((f) => unit[f]).length;
        return (
          <details key={group.title} className="group rounded-lg border border-slate-200" open={openFirst && index === 0}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium">
              <span>
                {group.title} <span className="font-normal text-muted">· {filled ? `${filled} terisi` : 'kosong'}</span>
              </span>
              <ChevronDown className="size-4 text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="grid gap-3 border-t border-slate-100 p-3 sm:grid-cols-2 xl:grid-cols-3">
              {fields.map((field) => (
                <Field key={field} label={LABELS[field]}>
                  <TextInput value={unit[field]} options={suggestions[field]} onChange={(v) => onField(field, v)} />
                </Field>
              ))}
            </div>
          </details>
        );
      })}
    </div>
  );
}

/**
 * Pilih Nomor Polisi -> field terisi otomatis (tetap bisa diedit).
 * `onSelect` menerima unit master; `onField` mengubah satu field.
 */
export function UnitSection({ unit = {}, onSelect, onField, onClear, children, hidden }) {
  const id = useId();
  const [source, setSource] = useState('');
  const mismatch = source && plateKey(unit.plat_no) !== plateKey(source);

  return (
    <Section
      title="Unit"
      description="Pilih Nomor Polisi untuk mengisi data otomatis. Semua isian tetap bisa diubah."
      actions={
        Object.values(unit).some(Boolean) && (
          <Button size="sm" variant="ghost" onClick={() => { setSource(''); onClear(); }}>
            Kosongkan unit
          </Button>
        )
      }
    >
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">
        Nomor Polisi
      </label>
      <NopolAutocomplete
        id={id}
        value={unit.plat_no ?? ''}
        onChange={(v) => onField('plat_no', v)}
        onSelect={(master) => {
          setSource(master.plat_no);
          onSelect(master);
        }}
      />
      {mismatch && (
        <p className="mt-2 flex items-start gap-1.5 text-xs text-muted">
          <Info className="size-4 shrink-0 text-brand-600" aria-hidden="true" />
          Data di bawah berasal dari {source}. Pilih plat dari daftar bila ingin memperbaruinya.
        </p>
      )}
      <UnitHistory plate={unit.plat_no} />
      {children}
      <UnitFields unit={unit} onField={onField} openFirst={!children} hidden={hidden} />
    </Section>
  );
}

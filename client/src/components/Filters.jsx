// Baris filter: pencarian, rentang tanggal (preset lalu kustom), area, status unit.
import { RotateCcw, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toDateInput } from '@fm/shared';
import { useDebounce, useFetch } from '../hooks/index.js';
import { Button, Select } from './ui.jsx';

const daysAgo = (n) => toDateInput(new Date(Date.now() - n * 86400000));

const PRESETS = [
  { value: 'today', label: 'Hari ini', range: () => [daysAgo(0), daysAgo(0)] },
  { value: '7', label: '7 hari terakhir', range: () => [daysAgo(6), daysAgo(0)] },
  { value: '30', label: '30 hari terakhir', range: () => [daysAgo(29), daysAgo(0)] },
  { value: '90', label: '90 hari terakhir', range: () => [daysAgo(89), daysAgo(0)] },
  { value: 'month', label: 'Bulan ini', range: () => [`${daysAgo(0).slice(0, 8)}01`, daysAgo(0)] },
];

function DateRange({ from, to, onChange, label }) {
  const [custom, setCustom] = useState(false);
  const preset = PRESETS.find((p) => {
    const [a, b] = p.range();
    return a === from && b === to;
  });
  const showInputs = custom || (!preset && (from || to));
  const value = showInputs ? 'custom' : (preset?.value ?? '');

  return (
    <>
      <div className="min-w-0 sm:w-44">
        <Select
          aria-label={label}
          value={value}
          placeholder="Semua tanggal"
          options={[...PRESETS, { value: 'custom', label: 'Pilih rentang…' }]}
          onChange={(next) => {
            setCustom(next === 'custom');
            if (next === 'custom') return;
            const [a, b] = PRESETS.find((p) => p.value === next)?.range() ?? ['', ''];
            onChange({ dateFrom: a, dateTo: b });
          }}
        />
      </div>
      {showInputs && (
        <div className="col-span-2 flex items-center gap-2 sm:col-span-1">
          <input type="date" className="control sm:w-40" aria-label="Dari tanggal" value={from ?? ''} max={to || undefined} onChange={(e) => onChange({ dateFrom: e.target.value })} />
          <span className="text-muted">–</span>
          <input type="date" className="control sm:w-40" aria-label="Sampai tanggal" value={to ?? ''} min={from || undefined} onChange={(e) => onChange({ dateTo: e.target.value })} />
        </div>
      )}
    </>
  );
}

function SearchInput({ value, onChange, placeholder }) {
  const [text, setText] = useState(value ?? '');
  const debounced = useDebounce(text, 350);

  useEffect(() => {
    if (debounced !== (value ?? '')) onChange(debounced);
    // Hanya bereaksi pada ketikan; `value` disinkronkan oleh efek di bawah.
  }, [debounced]);
  useEffect(() => {
    if (!value) setText('');
  }, [value]);

  return (
    <div className="relative col-span-2 min-w-0 sm:w-64">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
      <input type="search" className="control !pl-9" placeholder={placeholder} aria-label={placeholder} value={text} onChange={(e) => setText(e.target.value)} />
    </div>
  );
}

const asOptions = (values = []) => values.map((v) => ({ value: v, label: v }));

export default function Filters({ values, onChange, searchPlaceholder, dateLabel = 'Tanggal', withBrand, extra = [] }) {
  const { data: facets } = useFetch('/units/facets');
  const selects = [
    { key: 'area', label: 'Area', all: 'Semua area', options: asOptions(facets?.areas) },
    { key: 'status', label: 'Status unit', all: 'Semua status', options: asOptions(facets?.statuses) },
    ...(withBrand ? [{ key: 'brand', label: 'Brand', all: 'Semua brand', options: asOptions(facets?.brands) }] : []),
    ...extra,
  ];
  const keys = ['q', 'dateFrom', 'dateTo', ...selects.map((s) => s.key)];
  const active = keys.some((k) => values[k]);

  return (
    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
      {searchPlaceholder && <SearchInput value={values.q} onChange={(q) => onChange({ q })} placeholder={searchPlaceholder} />}
      <DateRange from={values.dateFrom} to={values.dateTo} onChange={onChange} label={dateLabel} />
      {selects.map((s) => (
        <div key={s.key} className="min-w-0 sm:w-44">
          <Select aria-label={s.label} value={values[s.key] ?? ''} placeholder={s.all} options={s.options} onChange={(v) => onChange({ [s.key]: v })} />
        </div>
      ))}
      {active && (
        <Button variant="ghost" icon={RotateCcw} onClick={() => onChange(Object.fromEntries(keys.map((k) => [k, ''])))}>
          Reset
        </Button>
      )}
    </div>
  );
}

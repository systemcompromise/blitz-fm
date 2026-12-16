// Dropdown pencarian Nomor Polisi dari master unit (debounce 250 ms, maks. 20 hasil).
import { useEffect, useId, useState } from 'react';
import { formatPlate, plateKey } from '@fm/shared';
import { useDebounce, useFetch } from '../hooks/index.js';
import { Spinner } from './ui.jsx';

/**
 * Tanpa `onEnterText`: isian bebas; master hanya dipakai bila dipilih (klik/panah) atau platnya sama persis.
 * Dengan `onEnterText`: mode "tambah ke daftar"; hasil pertama langsung tersorot dan ada pilihan tambah manual.
 */
export default function NopolAutocomplete({ id, label, value, onChange, onSelect, onEnterText, onSubmitText, placeholder = 'Ketik nomor polisi, mis. B 1234' }) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [pendingEnter, setPendingEnter] = useState(false);
  const debounced = useDebounce(value, 250);
  const { data, settled, error } = useFetch(open ? '/units/search' : null, { q: debounced });
  const results = data?.data ?? [];
  // Hasil yang tampil sudah sesuai dengan teks yang sedang diketik.
  const fresh = settled && debounced === value;

  const key = plateKey(value);
  const addMode = Boolean(onEnterText);
  const manual = Boolean(addMode && key && fresh && !results.some((u) => u.plat_key === key));
  const count = results.length + (manual ? 1 : 0);
  const current = active >= 0 ? active : addMode && key && fresh && count ? 0 : -1;

  useEffect(() => setActive(-1), [data]);
  useEffect(() => {
    document.getElementById(`${listId}-${current}`)?.scrollIntoView({ block: 'nearest' });
  }, [current, listId]);

  const choose = (unit) => {
    onSelect(unit);
    setOpen(false);
  };
  const addManual = () => {
    onEnterText(value);
    setOpen(false);
  };

  const applyEnter = () => {
    const exact = !addMode && fresh && results.find((u) => u.plat_key === key);
    if (current >= 0 && current < results.length) choose(results[current]);
    else if (manual && current === results.length) addManual();
    else if (exact) choose(exact);
    else {
      setOpen(false);
      onSubmitText?.(value);
    }
  };

  // Enter ditekan sebelum hasil pencarian datang: jalankan begitu hasilnya siap.
  useEffect(() => {
    if (!pendingEnter || !fresh) return;
    setPendingEnter(false);
    applyEnter();
  }, [pendingEnter, fresh]);

  const onKeyDown = (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive(count ? (Math.max(current, step > 0 ? -1 : 0) + step + count) % count : -1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (!open) return onSubmitText?.(value);
      if (addMode && !fresh && key) setPendingEnter(true);
      else applyEnter();
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  };

  const optionClass = (i) => `cursor-pointer border-b border-slate-100 px-3 py-2 last:border-0 ${i === current ? 'bg-brand-50' : 'hover:bg-slate-50'}`;

  return (
    <div className="relative">
      <input
        id={id}
        aria-label={label}
        className="control uppercase placeholder:normal-case"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && current >= 0 ? `${listId}-${current}` : undefined}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        placeholder={placeholder}
        value={value ?? ''}
        onChange={(e) => {
          onChange(e.target.value);
          setActive(-1);
          setPendingEnter(false);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onBlur={() => {
          setOpen(false);
          setPendingEnter(false);
        }}
        onKeyDown={onKeyDown}
      />
      {open && (
        <div className="card absolute inset-x-0 top-full z-30 mt-1 max-h-72 overflow-y-auto shadow-lg" onMouseDown={(e) => e.preventDefault()}>
          <ul id={listId} role="listbox" aria-label="Daftar unit">
            {results.map((unit, i) => (
              <li key={unit._id} id={`${listId}-${i}`} role="option" aria-selected={i === current} className={optionClass(i)} onClick={() => choose(unit)}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold">{unit.plat_no}</span>
                  <span className="truncate text-xs text-muted">{unit.status}</span>
                </div>
                <div className="truncate text-xs text-muted">
                  {[unit.unit_brand, unit.unit_type, unit.unit_colour, unit.rider_name, unit.area].filter(Boolean).join(' · ')}
                </div>
              </li>
            ))}
            {manual && (
              <li id={`${listId}-${results.length}`} role="option" aria-selected={results.length === current} className={optionClass(results.length)} onClick={addManual}>
                <span className="block text-sm">
                  Tambah <strong>{formatPlate(value)}</strong> secara manual
                </span>
                <span className="block text-xs text-muted">Tidak diambil dari master unit</span>
              </li>
            )}
          </ul>
          {!count && (
            <div className="px-3 py-3 text-sm text-muted">
              {error ? error.message : !fresh ? <Spinner label="Mencari…" /> : 'Tidak ditemukan di master unit. Plat tetap bisa diketik manual.'}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

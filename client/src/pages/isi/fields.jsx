// Komponen isian untuk form publik. Semua isian yang tampil wajib diisi.
import { Camera, Trash2 } from 'lucide-react';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { FOTO_MAKS_BYTE, formatPlate, plateKey } from '@fm/shared';
import { Button, Segmented, Spinner } from '../../components/ui.jsx';
import { useToast } from '../../context/feedback.jsx';
import { useDebounce, useFetch } from '../../hooks/index.js';
import { compressImage } from '../../lib/image.js';

export const PublicFormContext = createContext(null);
export const usePublicForm = () => useContext(PublicFormContext);

/** 'units.0.plat_no' -> ['units', 0, 'plat_no'] */
export const toKeys = (path) => path.split('.').map((k) => (/^\d+$/.test(k) ? Number(k) : k));
export const getPath = (source, path) => toKeys(path).reduce((node, key) => node?.[key], source);

function Label({ children }) {
  return (
    <span className="mb-1 block text-sm font-medium text-slate-700">
      {children}
      <span className="text-critical" aria-hidden="true">
        {' '}
        *
      </span>
    </span>
  );
}

export const ErrorText = ({ children }) => (children ? <span className="mt-1 block text-xs font-medium text-critical">{children}</span> : null);

/** Bingkai satu isian: label, pesan salah, dan penanda untuk digulir saat ditolak. */
export function Wrap({ path, label, hint, as: Tag = 'label', className = '', children }) {
  const error = usePublicForm().errors[path];
  return (
    <Tag className={`block min-w-0 ${className}`} data-invalid={error ? 'true' : undefined}>
      <Label>{label}</Label>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
      <ErrorText>{error}</ErrorText>
    </Tag>
  );
}

export function Text({ path, label, hint, className, options, multiline, onBlur, ...props }) {
  const { data, set, errors } = usePublicForm();
  const listId = `opsi-${path}`;
  const attributes = {
    className: `control ${errors[path] ? '!border-critical' : ''}`,
    value: getPath(data, path) ?? '',
    onChange: (event) => set(path, event.target.value),
    onBlur,
    required: true,
    ...props,
  };
  return (
    <Wrap path={path} label={label} hint={hint} className={className}>
      {multiline ? <textarea rows={3} {...attributes} /> : <input list={options ? listId : undefined} {...attributes} />}
      {options && (
        <datalist id={listId}>
          {options.map((o) => (
            <option key={o} value={o} />
          ))}
        </datalist>
      )}
    </Wrap>
  );
}

export function Pick({ path, label, hint, className, options }) {
  const { data, set } = usePublicForm();
  return (
    <Wrap path={path} label={label} hint={hint} className={className} as="div">
      <Segmented label={label} className="w-full" clearable={false} options={options} value={getPath(data, path) ?? ''} onChange={(v) => set(path, v)} />
    </Wrap>
  );
}

/** Foto diperkecil di HP sebelum dikirim. `slot` sama dengan yang dipakai server. */
export function Photo({ slot, label, hint }) {
  const { errors, photos, setPhoto } = usePublicForm();
  const toast = useToast();
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const photo = photos[slot];
  const error = errors[`foto.${slot}`];

  const pick = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      let blob = await compressImage(file);
      if (blob.size > FOTO_MAKS_BYTE) blob = await compressImage(file, 0.55);
      if (blob.size > FOTO_MAKS_BYTE) throw new Error('Foto terlalu besar.');
      setPhoto(slot, blob);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };
  const open = () => input.current.click();

  return (
    <div className="min-w-0" data-invalid={error ? 'true' : undefined}>
      <Label>{label}</Label>
      {photo ? (
        <div className={`flex items-center gap-3 rounded-lg border border-slate-200 p-2 ${busy ? 'opacity-50' : ''}`}>
          <img src={photo.url} alt={`Pratinjau ${label}`} className="size-24 shrink-0 rounded-md border border-slate-200 object-cover" />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" icon={Camera} loading={busy} onClick={open}>
              Ganti foto
            </Button>
            <Button size="sm" variant="ghost" icon={Trash2} onClick={() => setPhoto(slot, null)}>
              Hapus
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={open}
          className={`flex min-h-20 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed px-3 py-4 text-sm font-medium outline-none hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-brand-500 ${
            error ? 'border-critical text-critical' : 'border-slate-300 text-brand-600'
          }`}
        >
          {busy ? (
            <Spinner label="Memproses foto…" />
          ) : (
            <>
              <Camera className="size-5" aria-hidden="true" /> Ambil / pilih foto
            </>
          )}
        </button>
      )}
      <input ref={input} type="file" accept="image/*" className="hidden" data-slot={slot} onChange={pick} />
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
      <ErrorText>{error}</ErrorText>
    </div>
  );
}

/**
 * Nomor Polisi dengan pengecekan ke data unit. `onFound(unit | null)` dipanggil setiap hasil pencarian datang.
 * Publik hanya menerima brand, tipe, dan warna.
 */
export function Plate({ path, onFound }) {
  const { data, set } = usePublicForm();
  const value = getPath(data, path) ?? '';
  const debounced = useDebounce(value, 600);
  const key = plateKey(debounced);
  const lookup = useFetch(key.length >= 4 ? '/public/unit' : null, { plat: key });
  const current = lookup.settled && key === plateKey(value);
  const unit = current ? lookup.data?.unit : null;

  useEffect(() => {
    if (lookup.settled && lookup.data) onFound?.(lookup.data.unit);
    // Hanya saat hasil baru datang.
  }, [lookup.data]);

  const found = unit && [unit.unit_brand, unit.unit_type, unit.unit_colour].filter(Boolean).join(' · ');
  return (
    <Text
      path={path}
      label="Nomor Polisi"
      autoCapitalize="characters"
      autoComplete="off"
      spellCheck={false}
      placeholder="mis. B 1234 XYZ"
      onBlur={() => value && set(path, formatPlate(value))}
      hint={current && (unit ? `Terdaftar${found ? `: ${found}` : ''}` : 'Belum ada di data unit. Tetap bisa dikirim.')}
    />
  );
}

// Foto pada satu dokumen: lihat, unggah/ganti, dan hapus. Gambar diambil dengan token login.
import { Camera, ImageOff, Trash2, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { photoSlots, requiredPhotoSlots } from '@fm/shared';
import { useConfirm, useToast } from '../context/feedback.jsx';
import { api, blobUrl } from '../lib/api.js';
import { compressImage } from '../lib/image.js';
import { Button, Section, Select, Spinner } from './ui.jsx';

function useBlobUrl(path) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    if (!path) return undefined;
    const controller = new AbortController();
    let created = null;
    blobUrl(path, controller.signal)
      .then((value) => {
        created = value;
        if (controller.signal.aborted) URL.revokeObjectURL(value);
        else setUrl(value);
      })
      .catch(() => {});
    return () => {
      controller.abort();
      if (created) URL.revokeObjectURL(created);
      setUrl(null);
    };
  }, [path]);
  return url;
}

function Lightbox({ image, onClose }) {
  useEffect(() => {
    const onKey = (event) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-label={image.label} className="fixed inset-0 z-40 flex flex-col items-center justify-center gap-3 bg-black/85 p-4" onClick={onClose}>
      <img src={image.url} alt={image.label} className="max-h-[80vh] max-w-full rounded" />
      <p className="text-center text-sm text-white">{image.label}</p>
      <Button icon={X} autoFocus onClick={onClose}>
        Tutup
      </Button>
    </div>
  );
}

function Tile({ path, slot, label, photo, busy, onPick, onRemove, onOpen }) {
  const url = useBlobUrl(photo && `${path}/${photo._id}?v=${encodeURIComponent(photo.updatedAt)}`);
  return (
    <li className="flex min-w-0 flex-col rounded-lg border border-slate-200 p-2" data-slot={slot}>
      <p className="mb-1 line-clamp-2 min-h-8 text-xs font-medium">{label}</p>
      {photo ? (
        <button type="button" className="aspect-square w-full cursor-pointer overflow-hidden rounded-md bg-slate-100" onClick={() => url && onOpen({ url, label })} aria-label={`Perbesar foto ${label}`}>
          {url ? <img src={url} alt={label} className="size-full object-contain" /> : <Spinner />}
        </button>
      ) : (
        <div className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed border-slate-200 text-xs text-muted">
          <ImageOff className="size-5" aria-hidden="true" />
          Belum ada foto
        </div>
      )}
      <div className="mt-2 flex items-center justify-between gap-1">
        <Button size="sm" icon={photo ? Camera : Upload} loading={busy} aria-label={`${photo ? 'Ganti' : 'Unggah'} foto ${label}`} onClick={() => onPick(slot)}>
          {photo ? 'Ganti' : 'Unggah'}
        </Button>
        {photo && <Button size="sm" variant="ghost" icon={Trash2} className="!text-critical" aria-label={`Hapus foto ${label}`} onClick={() => onRemove(photo, label)} />}
      </div>
    </li>
  );
}

export default function PhotoGallery({ formKey, doc, onChange }) {
  const toast = useToast();
  const confirm = useConfirm();
  const input = useRef(null);
  const target = useRef('');
  const [busy, setBusy] = useState('');
  const [extra, setExtra] = useState('');
  const [open, setOpen] = useState(null);
  const path = `/forms/${formKey}/${doc._id}/photos`;

  const bySlot = new Map((doc.photos ?? []).map((p) => [p.slot, p]));
  const expected = new Set(requiredPhotoSlots(formKey, doc).map((s) => s.slot));
  const shown = photoSlots(formKey).filter((s) => bySlot.has(s.slot) || expected.has(s.slot));
  const others = photoSlots(formKey).filter((s) => !shown.includes(s));

  const pickFor = (slot) => {
    target.current = slot;
    input.current.click();
  };

  const upload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const slot = target.current;
    setBusy(slot);
    try {
      const body = new FormData();
      body.set('slot', slot);
      body.append('foto', await compressImage(file), `${slot}.jpg`);
      await api(path, { method: 'POST', body });
      toast.success('Foto disimpan.');
      setExtra('');
      onChange();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy('');
    }
  };

  const remove = async (photo, label) => {
    const ok = await confirm({ title: 'Hapus foto?', message: `Foto "${label}" akan dihapus permanen.`, confirmLabel: 'Hapus', danger: true });
    if (!ok) return;
    try {
      const result = await api(`${path}/${photo._id}`, { method: 'DELETE' });
      toast.success(result.message);
      onChange();
    } catch (error) {
      toast.error(error.message);
    }
  };

  return (
    <Section title={`Foto (${bySlot.size})`} description="Foto ikut tercetak di Word dan Excel.">
      {shown.length > 0 && (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {shown.map(({ slot, label }) => (
            <Tile key={slot} path={path} slot={slot} label={label} photo={bySlot.get(slot)} busy={busy === slot} onPick={pickFor} onRemove={remove} onOpen={setOpen} />
          ))}
        </ul>
      )}
      {others.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div className="min-w-0 flex-1 sm:max-w-xs">
            <Select aria-label="Bagian lain" value={extra} onChange={setExtra} placeholder="Tambah foto bagian lain…" options={others.map((s) => ({ value: s.slot, label: s.label }))} />
          </div>
          <Button icon={Upload} disabled={!extra} loading={Boolean(busy) && busy === extra} onClick={() => pickFor(extra)}>
            Pilih foto
          </Button>
        </div>
      )}
      <input ref={input} type="file" accept="image/*" className="hidden" data-testid="foto-input" onChange={upload} />
      {open && <Lightbox image={open} onClose={() => setOpen(null)} />}
    </Section>
  );
}

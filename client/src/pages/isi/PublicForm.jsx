// Pengisian satu form oleh pihak luar: semua wajib, dengan foto, langsung masuk database.
import { ArrowLeft, CircleCheck, Send } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, Navigate, useParams } from 'react-router-dom';
import { FORMS, requiredPhotoSlots, validatePublic } from '@fm/shared';
import { Button } from '../../components/ui.jsx';
import { useToast } from '../../context/feedback.jsx';
import { setPath } from '../../forms/common.js';
import { useTitle, useUnsavedGuard } from '../../hooks/index.js';
import { postForm } from '../../lib/api.js';
import { PublicFormContext, toKeys } from './fields.jsx';
import Form1Fields from './Form1Fields.jsx';
import Form2Fields from './Form2Fields.jsx';
import Form3Fields from './Form3Fields.jsx';
import PublicLayout from './PublicLayout.jsx';
import { INITIAL, newId } from './state.js';

const FIELDS = { form1: Form1Fields, form2: Form2Fields, form3: Form3Fields };

function Sent({ serialNo, onAgain }) {
  return (
    <div className="card p-6 text-center" role="status">
      <CircleCheck className="mx-auto size-12 text-good" aria-hidden="true" />
      <h1 className="mt-2 text-xl font-semibold">Form terkirim</h1>
      <p className="mt-3 text-sm text-muted">Nomor dokumen Anda</p>
      <p className="text-2xl font-bold break-words select-all">{serialNo}</p>
      <p className="mt-2 text-sm text-muted">Simpan atau tangkap layar nomor ini sebagai bukti.</p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <Button variant="primary" onClick={onAgain}>
          Isi form baru
        </Button>
        <Link to="/isi" className="btn btn-secondary">
          Pilih form lain
        </Link>
      </div>
    </div>
  );
}

function Filler({ form, onAgain }) {
  const Fields = FIELDS[form.key];
  const toast = useToast();
  const [data, setData] = useState(INITIAL[form.key]);
  const [photos, setPhotos] = useState({});
  const [submissionId] = useState(newId); // kirim ulang setelah koneksi putus tidak membuat dokumen ganda
  const [attempted, setAttempted] = useState(false);
  const [progress, setProgress] = useState(null);
  const [serialNo, setSerialNo] = useState(null);
  const dirty = useRef(false);
  const photoRef = useRef(photos);
  photoRef.current = photos;
  useUnsavedGuard(dirty);
  useTitle(`Isi ${form.menu}`);

  useEffect(() => () => Object.values(photoRef.current).forEach((p) => URL.revokeObjectURL(p.url)), []);

  const update = useCallback((change) => {
    setData(change);
    dirty.current = true;
  }, []);
  const set = useCallback((path, value) => update((current) => setPath(current, toKeys(path), value)), [update]);
  const setPhoto = useCallback((slot, blob) => {
    const old = photoRef.current[slot];
    if (old) URL.revokeObjectURL(old.url);
    const photo = blob && { blob, url: URL.createObjectURL(blob) };
    setPhotos(({ [slot]: removed, ...rest }) => (photo ? { ...rest, [slot]: photo } : rest));
    dirty.current = true;
  }, []);

  const check = () => validatePublic(form.key, data, (slot) => Boolean(photos[slot]));
  const errors = attempted ? check() : {};
  const missing = Object.keys(errors).length;

  const submit = async (event) => {
    event.preventDefault();
    const problems = Object.keys(check()).length;
    if (problems) {
      flushSync(() => setAttempted(true));
      document.querySelector('[data-invalid]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      toast.error(`Belum bisa dikirim: ${problems} isian atau foto belum lengkap.`);
      return;
    }
    toast.clear();
    const body = new FormData();
    body.set('data', JSON.stringify({ ...data, submissionId }));
    for (const { slot } of requiredPhotoSlots(form.key, data)) body.append(`foto:${slot}`, photos[slot].blob, `${slot}.jpg`);
    setProgress(0);
    try {
      const result = await postForm(`/public/forms/${form.key}`, body, setProgress);
      dirty.current = false;
      setSerialNo(result.serialNo);
      window.scrollTo(0, 0);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setProgress(null);
    }
  };

  // Enter di kolom isian tidak boleh mengirim form tanpa sengaja.
  const blockImplicitSubmit = (event) => {
    if (event.key === 'Enter' && event.target.tagName === 'INPUT') event.preventDefault();
  };

  if (serialNo) return <Sent serialNo={serialNo} onAgain={onAgain} />;

  const sending = progress !== null;
  return (
    <PublicFormContext.Provider value={{ data, set, update, errors, photos, setPhoto }}>
      <Link to="/isi" className="mb-1 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden="true" /> Pilih form lain
      </Link>
      <h1 className="text-xl font-semibold text-balance">{form.title}</h1>
      <p className="mt-0.5 mb-4 text-sm text-muted">
        Semua isian bertanda <span className="text-critical">*</span> wajib diisi.
      </p>
      <form onSubmit={submit} onKeyDown={blockImplicitSubmit} autoComplete="off" noValidate>
        <fieldset className="min-w-0 space-y-4" disabled={sending}>
          <Fields />
        </fieldset>
        <div className="sticky bottom-0 z-10 -mx-4 mt-4 border-t border-slate-200 bg-white/95 p-3 backdrop-blur">
          {missing > 0 && <p className="mb-2 text-center text-xs font-medium text-critical">{missing} isian atau foto belum lengkap</p>}
          <Button type="submit" variant="primary" icon={Send} loading={sending} className="w-full">
            {sending ? (progress < 1 ? `Mengunggah ${Math.round(progress * 100)}%` : 'Menyimpan…') : 'Kirim'}
          </Button>
        </div>
      </form>
    </PublicFormContext.Provider>
  );
}

export default function PublicForm() {
  const { formKey } = useParams();
  const [round, setRound] = useState(0);
  if (!Object.hasOwn(FORMS, formKey)) return <Navigate to="/isi" replace />;
  return (
    <PublicLayout>
      {/* `key` mengosongkan seluruh isian untuk kiriman berikutnya. */}
      <Filler key={`${formKey}-${round}`} form={FORMS[formKey]} onAgain={() => setRound((n) => n + 1)} />
    </PublicLayout>
  );
}

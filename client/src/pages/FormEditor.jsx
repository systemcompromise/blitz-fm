// Tambah / edit dokumen. Semua isian opsional.
import { ArrowLeft } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, ErrorBox, PageHeader, PageLoader } from '../components/ui.jsx';
import { useToast } from '../context/feedback.jsx';
import { setPath } from '../forms/common.js';
import modules from '../forms/index.js';
import { useTitle, useUnsavedGuard } from '../hooks/index.js';
import { api } from '../lib/api.js';

export default function FormEditor({ form, id }) {
  const { Editor, toState } = modules[form.key];
  const navigate = useNavigate();
  const toast = useToast();
  const [value, setValue] = useState(() => (id ? null : toState(null)));
  const [serialNo, setSerialNo] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const dirty = useRef(false);
  const [saving, setSaving] = useState(false);
  const title = id ? `Edit ${serialNo ?? 'dokumen'}` : `Tambah ${form.menu}`;
  useTitle(title);

  useEffect(() => {
    if (!id) return undefined;
    const controller = new AbortController();
    api(`/forms/${form.key}/${id}`, { signal: controller.signal })
      .then((doc) => {
        setValue(toState(doc));
        setSerialNo(doc.serialNo);
      })
      .catch((error) => error.name !== 'AbortError' && setLoadError(error));
    return () => controller.abort();
  }, [form.key, id, toState]);

  useUnsavedGuard(dirty);

  const update = useCallback((change) => {
    setValue(change);
    dirty.current = true;
  }, []);
  const set = useCallback((path, next) => update((v) => setPath(v, path, next)), [update]);

  const back = id ? `/${form.key}/${id}` : `/${form.key}`;

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const doc = await api(id ? `/forms/${form.key}/${id}` : `/forms/${form.key}`, { method: id ? 'PUT' : 'POST', body: value });
      dirty.current = false;
      toast.success(`Dokumen ${doc.serialNo} disimpan.`);
      navigate(`/${form.key}/${doc._id}`, { replace: true });
    } catch (error) {
      toast.error(error.message);
      setSaving(false);
    }
  };

  // Enter di kolom isian tidak boleh menyimpan formulir tanpa sengaja.
  const blockImplicitSubmit = (event) => {
    if (event.key === 'Enter' && event.target.tagName === 'INPUT') event.preventDefault();
  };

  if (loadError) return <ErrorBox error={loadError} />;
  if (!value) return <PageLoader />;

  return (
    <form onSubmit={submit} onKeyDown={blockImplicitSubmit} autoComplete="off" noValidate>
      <PageHeader
        title={title}
        subtitle={`${form.title}. Semua isian opsional.`}
        back={
          <Link to={back} className="mb-1 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
            <ArrowLeft className="size-4" aria-hidden="true" /> Kembali
          </Link>
        }
      />
      <div className="space-y-4">
        <Editor value={value} set={set} update={update} serialNo={serialNo} />
      </div>
      <div className="sticky bottom-0 z-10 -mx-4 mt-4 flex justify-end gap-2 border-t border-slate-200 bg-white/95 p-3 backdrop-blur sm:-mx-6 sm:px-6">
        <Button onClick={() => navigate(back)}>Batal</Button>
        <Button type="submit" variant="primary" loading={saving} className="min-w-32">
          Simpan
        </Button>
      </div>
    </form>
  );
}

// Lihat detail satu dokumen dan cetak.
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { SUMBER_PUBLIK, formatTanggalJam } from '@fm/shared';
import { PrintButtons } from '../components/actions.jsx';
import PhotoGallery from '../components/PhotoGallery.jsx';
import { Button, ErrorBox, PageHeader, PageLoader } from '../components/ui.jsx';
import { useConfirm, useToast } from '../context/feedback.jsx';
import modules from '../forms/index.js';
import { useFetch, useTitle } from '../hooks/index.js';
import { api } from '../lib/api.js';

export default function FormDetail({ form, id }) {
  const { Detail } = modules[form.key];
  const navigate = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();
  const { data: doc, error, reload } = useFetch(`/forms/${form.key}/${id}`);
  useTitle(doc?.serialNo ?? form.menu);

  const remove = async () => {
    const ok = await confirm({
      title: 'Hapus dokumen?',
      message: `Dokumen ${doc.serialNo} akan dihapus permanen. Nomor tersebut tidak akan dipakai lagi.`,
      confirmLabel: 'Hapus',
      danger: true,
    });
    if (!ok) return;
    try {
      const result = await api(`/forms/${form.key}/${id}`, { method: 'DELETE' });
      toast.success(result.message);
      navigate(`/${form.key}`, { replace: true });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const back = (
    <Link to={`/${form.key}`} className="mb-1 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
      <ArrowLeft className="size-4" aria-hidden="true" /> Daftar {form.menu}
    </Link>
  );

  if (error) return (<>{back}<ErrorBox error={error} onRetry={reload} /></>);
  if (!doc) return <PageLoader />;

  return (
    <>
      <PageHeader title={doc.serialNo} subtitle={form.title} back={back}>
        <Button variant="primary" icon={Pencil} onClick={() => navigate(`/${form.key}/${id}/edit`)}>
          Edit
        </Button>
        <PrintButtons formKey={form.key} id={id} />
        <Button icon={Trash2} className="!text-critical" onClick={remove}>
          Hapus
        </Button>
      </PageHeader>
      <div className="space-y-4">
        <Detail doc={doc} />
        <PhotoGallery formKey={form.key} doc={doc} onChange={reload} />
      </div>
      <p className="mt-4 text-xs text-muted">
        {doc.createdBy === SUMBER_PUBLIK ? 'Dikirim lewat form publik (tanpa login)' : `Dibuat oleh ${doc.createdBy || '–'}`} pada {formatTanggalJam(doc.createdAt)} · Diperbarui {formatTanggalJam(doc.updatedAt)}
      </p>
    </>
  );
}

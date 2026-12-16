// Daftar harga sparepart: tambah, ubah, hapus, unggah dan unduh Excel.
import { Download, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { formatRupiah, parseRupiah } from '@fm/shared';
import { useDownload } from '../../components/actions.jsx';
import DataTable from '../../components/DataTable.jsx';
import { Button, Field, Section, TextInput, formatNumber } from '../../components/ui.jsx';
import { useConfirm, useToast } from '../../context/feedback.jsx';
import { useFetch } from '../../hooks/index.js';
import { api } from '../../lib/api.js';

const EMPTY = { kode: '', kategori: '', nama: '', harga: '' };
const ACTION_LABEL = { baru: 'Baru', perbarui: 'Diperbarui', sama: 'Sama' };

const columns = [
  { key: 'nama', header: 'Nama Sparepart', primary: true, render: (s) => s.nama },
  { key: 'kode', header: 'Kode', className: 'whitespace-nowrap', render: (s) => s.kode },
  { key: 'kategori', header: 'Kategori', render: (s) => s.kategori || '–' },
  { key: 'harga', header: 'Harga Satuan (Rp)', className: 'whitespace-nowrap', render: (s) => formatRupiah(s.harga) },
];

function PartForm({ part, categories, onDone, onCancel }) {
  const toast = useToast();
  const [value, setValue] = useState({ ...part, harga: part.harga === '' ? '' : formatRupiah(part.harga) });
  const [saving, setSaving] = useState(false);
  const change = (key) => (v) => setValue((current) => ({ ...current, [key]: v }));

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const saved = await api(part._id ? `/sparepart/${part._id}` : '/sparepart', { method: part._id ? 'PUT' : 'POST', body: value });
      toast.success(`${saved.nama} disimpan.`);
      onDone();
    } catch (error) {
      toast.error(error.message);
      setSaving(false);
    }
  };

  return (
    <Section title={part._id ? `Ubah ${part.kode}` : 'Tambah sparepart'}>
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" autoComplete="off">
        <Field label="Kode Sparepart">
          <TextInput value={value.kode} onChange={change('kode')} autoCapitalize="characters" autoFocus />
        </Field>
        <Field label="Kategori">
          <TextInput value={value.kategori} onChange={change('kategori')} options={categories} />
        </Field>
        <Field label="Nama Sparepart">
          <TextInput value={value.nama} onChange={change('nama')} />
        </Field>
        <Field label="Harga Satuan (Rp)">
          <TextInput value={value.harga} onChange={change('harga')} inputMode="numeric" onBlur={() => change('harga')(formatRupiah(parseRupiah(value.harga)))} />
        </Field>
        <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
          <Button type="submit" variant="primary" loading={saving}>
            Simpan
          </Button>
          <Button onClick={onCancel}>Batal</Button>
        </div>
      </form>
    </Section>
  );
}

function ImportPanel({ upload, onDone, onCancel }) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const { summary, rows, skipped } = upload.preview;
  const changes = rows.filter((r) => r.action !== 'sama');

  const commit = async () => {
    setSaving(true);
    try {
      const body = new FormData();
      body.append('file', upload.file);
      const result = await api('/sparepart/import/commit', { method: 'POST', body });
      toast.success(`Daftar harga diperbarui: ${result.inserted} baru, ${result.updated} diubah.`);
      onDone();
    } catch (error) {
      toast.error(error.message);
      setSaving(false);
    }
  };

  return (
    <Section title="Pratinjau unggahan" description={upload.file.name}>
      <p className="text-sm">
        <strong>{formatNumber(summary.baru)}</strong> baru · <strong>{formatNumber(summary.diperbarui)}</strong> diperbarui ·{' '}
        <strong>{formatNumber(summary.sama)}</strong> tidak berubah · <strong>{formatNumber(summary.dilewati)}</strong> dilewati
      </p>
      {changes.length > 0 && (
        <ul className="mt-2 max-h-72 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 text-sm">
          {changes.map((row) => (
            <li key={row.kode} className="flex flex-wrap justify-between gap-x-3 px-3 py-2">
              <span>
                <span className="font-medium">{row.nama}</span> <span className="text-muted">({row.kode})</span>
              </span>
              <span className="whitespace-nowrap">
                {ACTION_LABEL[row.action]} ·{' '}
                {row.action === 'perbarui' && row.harga !== null && row.harga !== row.hargaLama && <span className="text-muted line-through">{formatRupiah(row.hargaLama)}</span>}{' '}
                {row.harga === null ? 'harga tetap' : `Rp ${formatRupiah(row.harga)}`}
              </span>
            </li>
          ))}
        </ul>
      )}
      {skipped.length > 0 && (
        <ul className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm">
          {skipped.map((s) => (
            <li key={`${s.line}-${s.reason}`}>
              Baris {s.line}: {s.reason}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="primary" loading={saving} disabled={!changes.length} onClick={commit}>
          {changes.length ? `Simpan ${formatNumber(changes.length)} perubahan` : 'Tidak ada perubahan'}
        </Button>
        <Button onClick={onCancel}>Batal</Button>
      </div>
    </Section>
  );
}

export default function PriceList() {
  const toast = useToast();
  const confirm = useConfirm();
  const [downloading, runDownload] = useDownload();
  const { data, error, loading, reload } = useFetch('/sparepart');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [upload, setUpload] = useState(null);
  const [reading, setReading] = useState(false);
  const input = useRef(null);

  const needle = search.trim().toLowerCase();
  const rows = data?.data.filter((s) => `${s.kode} ${s.nama} ${s.kategori}`.toLowerCase().includes(needle));

  const read = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setReading(true);
    try {
      const body = new FormData();
      body.append('file', file);
      setUpload({ file, preview: await api('/sparepart/import/preview', { method: 'POST', body }) });
      setEditing(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setReading(false);
    }
  };

  const remove = async (part) => {
    const ok = await confirm({
      title: 'Hapus sparepart?',
      message: `${part.nama} (${part.kode}) dihapus dari daftar harga. Catatan biaya yang sudah ada tidak berubah.`,
      confirmLabel: 'Hapus',
      danger: true,
    });
    if (!ok) return;
    try {
      const result = await api(`/sparepart/${part._id}`, { method: 'DELETE' });
      toast.success(result.message);
      reload();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const done = () => {
    setEditing(null);
    setUpload(null);
    reload();
  };

  return (
    <div className="space-y-4">
      {editing && <PartForm key={editing._id ?? 'baru'} part={editing} categories={data?.categories} onDone={done} onCancel={() => setEditing(null)} />}
      {upload && <ImportPanel upload={upload} onDone={done} onCancel={() => setUpload(null)} />}

      <section className="card">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-3">
          <input type="search" className="control sm:w-64" placeholder="Cari kode, nama, kategori…" aria-label="Cari sparepart" value={search} onChange={(e) => setSearch(e.target.value)} />
          <div className="flex flex-wrap gap-2 sm:ml-auto">
            <Button size="sm" icon={Plus} onClick={() => setEditing(EMPTY)}>
              Tambah
            </Button>
            <Button size="sm" icon={Upload} loading={reading} onClick={() => input.current.click()}>
              Unggah Excel
            </Button>
            <Button size="sm" icon={Download} loading={downloading === 'harga'} onClick={() => runDownload('harga', '/sparepart/export.xlsx')}>
              Unduh Excel
            </Button>
          </div>
          <input ref={input} type="file" accept=".xlsx,.xls,.csv" className="hidden" data-testid="harga-input" onChange={read} />
        </div>
        <DataTable
          columns={columns}
          rows={rows}
          loading={loading}
          error={error}
          onRetry={reload}
          empty={needle ? 'Tidak ada sparepart yang cocok.' : 'Daftar harga masih kosong. Unggah file Excel atau tambah satu per satu.'}
          actions={(part) => (
            <>
              <Button variant="ghost" size="sm" icon={Pencil} title="Edit" aria-label={`Edit ${part.kode}`} className="max-md:flex-1" onClick={() => { setUpload(null); setEditing(part); window.scrollTo(0, 0); }}>
                <span className="md:hidden">Edit</span>
              </Button>
              <Button variant="ghost" size="sm" icon={Trash2} title="Hapus" aria-label={`Hapus ${part.kode}`} className="max-md:flex-1 !text-critical" onClick={() => remove(part)}>
                <span className="md:hidden">Hapus</span>
              </Button>
            </>
          )}
        />
        {data && <p className="border-t border-slate-200 p-3 text-sm text-muted">{formatNumber(rows.length)} dari {formatNumber(data.data.length)} sparepart</p>}
      </section>
    </div>
  );
}

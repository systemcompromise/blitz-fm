// Unggah Excel/CSV untuk data master unit: unduh template -> pratinjau -> simpan.
import { ArrowLeft, Download, TriangleAlert, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { IMPORT_COLUMNS, formatTanggal } from '@fm/shared';
import { useDownload } from '../components/actions.jsx';
import DataTable, { Pagination } from '../components/DataTable.jsx';
import { Button, PageHeader, Section, Spinner, StatCard, formatNumber } from '../components/ui.jsx';
import { useToast } from '../context/feedback.jsx';
import { useDebounce, useFetch, useTitle } from '../hooks/index.js';
import { api } from '../lib/api.js';

const BY_HEADER = new Map(IMPORT_COLUMNS.map((c) => [c.header, c]));

function cell(column, row) {
  const value = column.field === 'plat_no' ? row.plat_no : row[column.field];
  if (column.type === 'date') return formatTanggal(value);
  return value ?? '';
}

function ActionTag({ action }) {
  return (
    <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${action === 'baru' ? 'border-green-200 bg-green-50' : 'border-brand-100 bg-brand-50'}`}>
      {action === 'baru' ? 'Baru' : 'Diperbarui'}
    </span>
  );
}

function MessageList({ title, items }) {
  if (!items.length) return null;
  return (
    <details className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm" open={items.length <= 5}>
      <summary className="flex cursor-pointer items-center gap-2 font-medium">
        <TriangleAlert className="size-4 shrink-0 text-amber-500" aria-hidden="true" />
        {title}
      </summary>
      <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto">
        {items.map((item, i) => (
          <li key={i} className="break-words">
            {item}
          </li>
        ))}
      </ul>
    </details>
  );
}

function Preview({ preview }) {
  const { summary, columns, rows, skipped, warnings } = preview;
  const shown = columns.recognized.map((h) => BY_HEADER.get(h));
  const more = (total, list) => (total > list.length ? ` (ditampilkan ${list.length} pertama)` : '');

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Baris terbaca" value={formatNumber(summary.total)} />
        <StatCard label="Baris valid" value={formatNumber(summary.valid)} />
        <StatCard label="Unit baru" value={formatNumber(summary.baru)} />
        <StatCard label="Diperbarui" value={formatNumber(summary.diperbarui)} />
        <StatCard label="Dilewati" value={formatNumber(summary.dilewati)} />
      </div>
      {summary.ganda > 0 && <p className="text-sm text-muted">{formatNumber(summary.ganda)} baris dengan PLAT NO ganda digabung menjadi satu.</p>}
      <p className="text-sm text-muted">
        {columns.recognized.length} kolom dikenali.
        {columns.unknown.length > 0 && ` Diabaikan: ${columns.unknown.join(', ')}.`}
        {columns.missing.length > 0 && ` ${columns.missing.length} kolom template tidak ada di file (data lama tidak diubah).`}
      </p>

      <MessageList
        title={`${formatNumber(summary.dilewati)} baris dilewati${more(summary.dilewati, skipped)}`}
        items={skipped.map((s) => `Baris ${s.line}: ${s.reason}`)}
      />
      <MessageList
        title={`${formatNumber(summary.peringatan)} peringatan${more(summary.peringatan, warnings)}`}
        items={warnings.map((w) => `Baris ${w.line} (${w.plat_no}): ${w.message}`)}
      />

      {rows.length > 0 && (
        <div className="max-h-96 overflow-auto rounded-lg border border-slate-200">
          <table className="w-max min-w-full text-xs">
            <thead className="sticky top-0 bg-slate-100 text-left">
              <tr>
                <th scope="col" className="px-2 py-2">Baris</th>
                <th scope="col" className="px-2 py-2">Aksi</th>
                {shown.map((c) => (
                  <th key={c.field} scope="col" className="px-2 py-2 whitespace-nowrap">
                    {c.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {rows.map((row) => (
                <tr key={row.line}>
                  <td className="px-2 py-1.5">{row.line}</td>
                  <td className="px-2 py-1.5">
                    <ActionTag action={row.action} />
                  </td>
                  {shown.map((c) => (
                    <td key={c.field} className="max-w-64 truncate px-2 py-1.5 whitespace-nowrap" title={String(cell(c, row))}>
                      {cell(c, row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {preview.summary.baru + preview.summary.diperbarui > rows.length && (
        <p className="text-xs text-muted">Pratinjau menampilkan {rows.length} unit pertama; semua unit valid akan disimpan.</p>
      )}
    </div>
  );
}

const UNIT_COLUMNS = [
  { key: 'plat', header: 'Nomor Polisi', sortKey: 'plat_no', primary: true, className: 'font-medium whitespace-nowrap', render: (u) => u.plat_no },
  { key: 'brand', header: 'Brand / Tipe', sortKey: 'unit_brand', render: (u) => [u.unit_brand, u.unit_type].filter(Boolean).join(' ') || '–' },
  { key: 'rider', header: 'Rider', sortKey: 'rider_name', render: (u) => u.rider_name || '–' },
  { key: 'area', header: 'Area', sortKey: 'area', render: (u) => u.area || '–' },
  { key: 'status', header: 'Status', sortKey: 'status', render: (u) => u.status || '–' },
  { key: 'ho', header: 'HO Date', sortKey: 'ho_date', render: (u) => formatTanggal(u.ho_date) || '–' },
];

function UnitTable({ version }) {
  const [query, setQuery] = useState({ q: '', page: 1, limit: 10, sort: 'updatedAt', order: 'desc' });
  const q = useDebounce(query.q, 350);
  const list = useFetch('/units', { ...query, q, v: version });
  const change = (changes) => setQuery((c) => ({ ...c, page: 1, ...changes }));

  return (
    <section className="card">
      <div className="flex flex-col gap-2 border-b border-slate-200 p-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-base font-semibold">Data master unit</h2>
        <input type="search" className="control sm:w-72" placeholder="Cari nopol, rider, VIN, IMEI…" aria-label="Cari unit" value={query.q} onChange={(e) => change({ q: e.target.value })} />
      </div>
      <DataTable
        columns={UNIT_COLUMNS}
        rows={list.data?.data}
        loading={list.loading}
        error={list.error}
        onRetry={list.reload}
        sort={query.sort}
        order={query.order}
        onSort={(sort) => change({ sort, order: query.sort === sort && query.order === 'asc' ? 'desc' : 'asc' })}
        empty="Belum ada data unit."
      />
      <Pagination result={list.data} onPage={(page) => change({ page })} onLimit={(limit) => change({ limit: Number(limit) })} />
    </section>
  );
}

export default function ImportUnits() {
  const toast = useToast();
  const [downloading, runDownload] = useDownload();
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState('');
  const [overwriteEmpty, setOverwriteEmpty] = useState(false);
  const [version, setVersion] = useState(0);
  useTitle('Unggah Data Unit');

  const send = (path, selected) => {
    const body = new FormData();
    body.append('file', selected);
    body.append('overwriteEmpty', String(overwriteEmpty));
    return api(path, { method: 'POST', body });
  };

  const reset = () => {
    setFile(null);
    setPreview(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  const choose = async (selected) => {
    if (!selected) return;
    setFile(selected);
    setPreview(null);
    setResult(null);
    setBusy('preview');
    try {
      setPreview(await send('/units/import/preview', selected));
    } catch (error) {
      toast.error(error.message);
      reset();
    } finally {
      setBusy('');
    }
  };

  const commit = async () => {
    setBusy('commit');
    try {
      const saved = await send('/units/import/commit', file);
      setResult(saved);
      toast.success(`Tersimpan: ${formatNumber(saved.inserted)} unit baru, ${formatNumber(saved.updated)} diperbarui.`);
      reset();
      setVersion((v) => v + 1);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy('');
    }
  };

  const validCount = preview ? preview.summary.baru + preview.summary.diperbarui : 0;

  return (
    <>
      <PageHeader
        title="Unggah Data Unit"
        subtitle="Data master dipakai untuk pencarian Nomor Polisi dan isi otomatis form."
        back={
          <Link to="/" className="mb-1 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
            <ArrowLeft className="size-4" aria-hidden="true" /> Dashboard
          </Link>
        }
      >
        <Button icon={Download} loading={downloading === 'template'} onClick={() => runDownload('template', '/units/template')}>
          Unduh Template Excel
        </Button>
      </PageHeader>

      <div className="space-y-4">
        <Section title="Pilih file" description="Excel (.xlsx, .xls) atau CSV, maksimal 15 MB. PLAT NO yang sudah ada akan diperbarui, bukan diduplikasi.">
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            aria-label="File data unit"
            disabled={Boolean(busy)}
            onChange={(e) => choose(e.target.files[0])}
            className="block w-full text-sm file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-brand-600 file:px-3.5 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-brand-700"
          />
          {busy === 'preview' && <div className="mt-3"><Spinner label="Membaca file…" /></div>}

          {preview && (
            <div className="mt-4 space-y-4">
              <Preview preview={preview} />
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" className="mt-1 size-4" checked={overwriteEmpty} onChange={(e) => setOverwriteEmpty(e.target.checked)} />
                <span>
                  Sel kosong menghapus nilai lama
                  <span className="block text-xs text-muted">Biarkan tidak dicentang agar sel kosong tidak mengubah data yang sudah ada.</span>
                </span>
              </label>
              <div className="flex flex-wrap justify-end gap-2">
                <Button onClick={reset} disabled={Boolean(busy)}>Batal</Button>
                <Button variant="primary" icon={Upload} loading={busy === 'commit'} disabled={!validCount} onClick={commit}>
                  Simpan {formatNumber(validCount)} unit
                </Button>
              </div>
            </div>
          )}

          {result && (
            <p role="status" className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm">
              Impor selesai: {formatNumber(result.inserted)} unit baru, {formatNumber(result.updated)} diperbarui, {formatNumber(result.skipped)} baris dilewati, {formatNumber(result.warnings)} peringatan.
            </p>
          )}
        </Section>

        <UnitTable version={version} />
      </div>
    </>
  );
}

// Dashboard Utama: ringkasan, grafik, dan tabel gabungan semua form.
import { FileSpreadsheet, FileText, Plus, Upload } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FORMS, FORM_KEYS, formatTanggal, labelOf } from '@fm/shared';
import { RowActions, useDownload } from '../components/actions.jsx';
import BarList from '../components/BarList.jsx';
import { PlateCell, PublicBadge } from '../components/cells.jsx';
import DataTable, { Pagination } from '../components/DataTable.jsx';
import Filters from '../components/Filters.jsx';
import UnitCheck from '../components/UnitCheck.jsx';
import { Button, ErrorBox, PageHeader, Segmented, Select, StatCard, StatusBadge, formatNumber } from '../components/ui.jsx';
import { useDebounce, useFetch, useQueryState, useTitle } from '../hooks/index.js';
import { shortList, unitValues } from '../lib/format.js';
import CostStats from './sparepart/CostStats.jsx';

const CHART_SOURCES = [
  { value: 'unit', label: 'Data Unit' },
  { value: 'dokumen', label: 'Dokumen Form' },
];

const statusNote = (key, byStatus) => {
  const parts = FORMS[key].statusOptions.filter((o) => byStatus[o.value]).map((o) => `${formatNumber(byStatus[o.value])} ${o.label}`);
  if (byStatus.kosong) parts.push(`${formatNumber(byStatus.kosong)} belum diisi`);
  return parts.join(' · ') || 'Belum ada dokumen';
};

const columns = [
  {
    key: 'serial',
    header: 'No. Dokumen',
    sortKey: 'serialNo',
    primary: true,
    render: (d) => (
      <>
        <Link className="font-medium whitespace-nowrap text-brand-600 hover:underline" to={`/${d.form}/${d._id}`}>
          {d.serialNo}
        </Link>
        <PublicBadge doc={d} />
        <span className="block text-xs font-normal text-muted">{FORMS[d.form].menu}</span>
      </>
    ),
  },
  { key: 'tanggal', header: 'Tanggal', sortKey: 'effectiveDate', render: (d) => formatTanggal(d.effectiveDate) },
  { key: 'plat', header: 'Nomor Polisi', sortKey: 'units.plat_no', render: (d) => <PlateCell doc={d} /> },
  { key: 'area', header: 'Area', sortKey: 'units.area', render: (d) => shortList(unitValues(d, (u) => u.area)) },
  { key: 'statusUnit', header: 'Status Unit', sortKey: 'units.status', render: (d) => shortList(unitValues(d, (u) => u.status)) },
  {
    key: 'statusDok',
    header: 'Status Dokumen',
    render: (d) => <StatusBadge value={d.docStatus} label={labelOf(FORMS[d.form].statusOptions, d.docStatus)} />,
  },
];

function Summary({ shared, form, setQuery }) {
  const { data, error, loading, reload } = useFetch('/dashboard/summary', shared);
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const totalDocs = data?.forms.reduce((sum, f) => sum + f.total, 0);

  return (
    <div className={`space-y-3 transition-opacity ${loading && data ? 'opacity-50' : ''}`}>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard label="Total unit" value={data ? formatNumber(data.totalUnits) : '…'} note={data && `Data master · ${formatNumber(data.totalAreas)} area`} />
        <StatCard label="Total dokumen" value={data ? formatNumber(totalDocs) : '…'} note="Gabungan semua form" active={false} />
        {FORM_KEYS.map((key) => {
          const stat = data?.forms.find((f) => f.key === key);
          return (
            <StatCard
              key={key}
              label={FORMS[key].menu}
              value={stat ? formatNumber(stat.total) : '…'}
              note={stat && statusNote(key, stat.byStatus)}
              active={form === key}
              onClick={() => setQuery({ form: form === key ? '' : key })}
            />
          );
        })}
      </div>

      {data?.unitStatus.length > 0 && (
        <div className="card p-4">
          <h2 className="mb-2 text-sm font-semibold">Status unit</h2>
          <div className="flex flex-wrap gap-2">
            {data.unitStatus.map((s) => {
              const selectable = s.label !== 'Tidak diisi';
              const active = selectable && shared.status?.toUpperCase() === s.label;
              return (
                <button
                  key={s.label}
                  type="button"
                  disabled={!selectable}
                  aria-pressed={selectable ? active : undefined}
                  onClick={() => setQuery({ status: active ? '' : s.label })}
                  className={`rounded-lg border px-3 py-1.5 text-left ${selectable ? 'cursor-pointer hover:border-brand-500' : ''} ${active ? 'border-brand-500 bg-brand-50' : 'border-slate-200'}`}
                >
                  <span className="block text-xs text-muted">{s.label}</span>
                  <span className="text-lg font-semibold">{formatNumber(s.value)}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function Charts({ shared, setQuery }) {
  const [source, setSource] = useState('unit');
  const { data, error, loading, reload } = useFetch('/dashboard/charts', { ...shared, source });
  const unit = source === 'unit' ? 'unit' : 'dokumen';
  const charts = [
    { key: 'area', title: `${source === 'unit' ? 'Unit' : 'Dokumen'} per area`, filter: 'area' },
    { key: 'status', title: `${source === 'unit' ? 'Unit' : 'Dokumen'} per status unit`, filter: 'status' },
    { key: 'brand', title: `${source === 'unit' ? 'Unit' : 'Dokumen'} per brand` },
    { key: 'category', title: `${source === 'unit' ? 'Unit' : 'Dokumen'} per kategori` },
  ];

  return (
    <section aria-label="Grafik" className="mt-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold">Grafik</h2>
          <p className="text-xs text-muted">
            {source === 'unit' ? 'Dari data master unit (filter tanggal memakai HO Date).' : 'Dari dokumen form (filter tanggal memakai tanggal dokumen).'} Klik batang area atau status untuk memfilter.
          </p>
        </div>
        <Segmented label="Sumber data grafik" clearable={false} options={CHART_SOURCES} value={source} onChange={setSource} />
      </div>
      {error ? (
        <ErrorBox error={error} onRetry={reload} />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {charts.map((c) => (
            <BarList
              key={c.key}
              title={c.title}
              data={data?.[c.key]}
              unit={unit}
              showShare={source === 'unit'}
              loading={loading}
              selected={c.filter ? shared[c.filter] : undefined}
              onSelect={c.filter ? (value) => setQuery({ [c.filter]: value }) : undefined}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [query, setQuery] = useQueryState();
  const [downloading, runDownload] = useDownload();
  const { dateFrom, dateTo, area, status, form = '', sort = 'createdAt', order = 'desc', limit = '10', page = '1' } = query;
  const shared = { dateFrom, dateTo, area, status };
  const [search, setSearch] = useState(query.q ?? '');
  const q = useDebounce(search, 350);
  const tableParams = { ...shared, form, q, sort, order, limit, page };
  const list = useFetch('/dashboard/documents', tableParams);
  useTitle('Dashboard Utama');

  return (
    <>
      <PageHeader title="Dashboard Utama" subtitle="Gabungan semua form, data master unit, dan biaya sparepart.">
        <Button variant="primary" icon={Plus} onClick={() => navigate('/sparepart/biaya/baru')}>
          Input Biaya Sparepart
        </Button>
        <Button icon={Upload} onClick={() => navigate('/units/import')}>
          Unggah Data Unit
        </Button>
      </PageHeader>

      <div className="mb-5">
        <UnitCheck plate={query.cek ?? ''} onPlate={(cek) => setQuery({ cek })} />
      </div>

      <div className="mb-3">
        <Filters values={query} onChange={setQuery} />
      </div>

      <Summary shared={shared} form={form} setQuery={setQuery} />
      <Charts shared={shared} setQuery={setQuery} />

      <section className="mt-5" aria-label="Biaya sparepart">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">Biaya Sparepart</h2>
          <Link className="text-sm font-medium text-brand-600 hover:underline" to="/sparepart">
            Lihat semua
          </Link>
        </div>
        <CostStats filters={shared} />
      </section>

      <section className="card mt-5">
        <div className="space-y-3 border-b border-slate-200 p-3">
          <h2 className="text-base font-semibold">Semua dokumen</h2>
          <div className="grid gap-2 sm:flex sm:flex-wrap sm:items-center">
            <input
              type="search"
              className="control sm:w-64"
              placeholder="Cari nomor, nopol, rider…"
              aria-label="Cari dokumen"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                if (page !== '1') setQuery({ page: '' });
              }}
            />
            <div className="sm:w-60">
              <Select
                aria-label="Jenis form"
                value={form}
                placeholder="Semua jenis form"
                options={FORM_KEYS.map((key) => ({ value: key, label: FORMS[key].menu }))}
                onChange={(value) => setQuery({ form: value })}
              />
            </div>
            <div className="flex gap-2 sm:ml-auto">
              <Button size="sm" icon={FileSpreadsheet} loading={downloading === 'xlsx'} onClick={() => runDownload('xlsx', '/dashboard/documents/export.xlsx', tableParams)}>
                Export Excel
              </Button>
              <Button size="sm" icon={FileText} loading={downloading === 'docx'} onClick={() => runDownload('docx', '/dashboard/documents/export.docx', tableParams)}>
                Export Word
              </Button>
            </div>
          </div>
        </div>
        <DataTable
          columns={columns}
          rows={list.data?.data}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          sort={sort}
          order={order}
          onSort={(field) => setQuery({ sort: field, order: sort === field && order === 'asc' ? 'desc' : 'asc' })}
          empty="Belum ada dokumen yang cocok."
          actions={(row) => <RowActions formKey={row.form} row={row} />}
        />
        <Pagination result={list.data} onPage={(p) => setQuery({ page: p })} onLimit={(l) => setQuery({ limit: l })} />
      </section>
    </>
  );
}

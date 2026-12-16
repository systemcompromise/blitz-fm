// Daftar dokumen satu jenis form: statistik, filter, tabel, export.
import { FileSpreadsheet, Plus } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { formatRupiah, formatTanggal, labelOf } from '@fm/shared';
import { RowActions, useDownload } from '../components/actions.jsx';
import BarList from '../components/BarList.jsx';
import { PlateCell, PublicBadge } from '../components/cells.jsx';
import DataTable, { Pagination } from '../components/DataTable.jsx';
import Filters from '../components/Filters.jsx';
import PublicLink from '../components/PublicLink.jsx';
import { Button, ErrorBox, PageHeader, StatCard, StatusBadge, formatNumber } from '../components/ui.jsx';
import { useConfirm, useToast } from '../context/feedback.jsx';
import modules from '../forms/index.js';
import { useFetch, useQueryState, useTitle } from '../hooks/index.js';
import { api } from '../lib/api.js';
import { shortList, unitValues } from '../lib/format.js';

export default function FormList({ form }) {
  const navigate = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();
  const [exporting, runDownload] = useDownload();
  const [query, setQuery] = useQueryState();
  const { sort = 'createdAt', order = 'desc', limit = '10', page = '1' } = query;
  const listParams = { ...query, sort, order, limit, page };

  const list = useFetch(`/forms/${form.key}`, listParams);
  const stats = useFetch(`/forms/${form.key}/stats`);
  useTitle(form.menu);

  const columns = [
    {
      key: 'serial',
      header: 'No. Dokumen',
      sortKey: 'serialNo',
      primary: true,
      className: 'whitespace-nowrap font-medium',
      render: (d) => (
        <>
          <Link className="text-brand-600 hover:underline" to={`/${form.key}/${d._id}`}>
            {d.serialNo}
          </Link>
          <PublicBadge doc={d} />
        </>
      ),
    },
    { key: 'tanggal', header: 'Tanggal', sortKey: 'effectiveDate', render: (d) => formatTanggal(d.effectiveDate) },
    { key: 'plat', header: 'Nomor Polisi', sortKey: 'units.plat_no', render: (d) => <PlateCell doc={d} /> },
    ...modules[form.key].listColumns,
    { key: 'area', header: 'Area', sortKey: 'units.area', render: (d) => shortList(unitValues(d, (u) => u.area)) },
    { key: 'statusUnit', header: 'Status Unit', sortKey: 'units.status', render: (d) => shortList(unitValues(d, (u) => u.status)) },
    {
      key: 'statusDok',
      header: form.statusLabel,
      sortKey: form.statusField,
      render: (d) => <StatusBadge value={d[form.statusField]} label={labelOf(form.statusOptions, d[form.statusField])} />,
    },
  ];

  const sortBy = (field) => setQuery({ sort: field, order: sort === field && order === 'asc' ? 'desc' : 'asc' });

  const remove = async (row) => {
    const ok = await confirm({
      title: 'Hapus dokumen?',
      message: `Dokumen ${row.serialNo} akan dihapus permanen. Nomor tersebut tidak akan dipakai lagi.`,
      confirmLabel: 'Hapus',
      danger: true,
    });
    if (!ok) return;
    try {
      const result = await api(`/forms/${form.key}/${row._id}`, { method: 'DELETE' });
      toast.success(result.message);
      // Halaman terakhir menjadi kosong -> mundur satu halaman.
      if (list.data?.data.length === 1 && Number(page) > 1) setQuery({ page: Number(page) - 1 });
      else list.reload();
      stats.reload();
    } catch (error) {
      toast.error(error.message);
    }
  };

  const s = stats.data;
  const statusFilter = (value) => setQuery({ docStatus: query.docStatus === value ? '' : value });

  return (
    <>
      <PageHeader title={form.menu} subtitle={form.title}>
        <Button variant="primary" icon={Plus} onClick={() => navigate(`/${form.key}/baru`)}>
          Tambah
        </Button>
      </PageHeader>

      <PublicLink formKey={form.key} />
      <ErrorBox error={stats.error} onRetry={stats.reload} />
      {s && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <StatCard label="Total dokumen" value={formatNumber(s.total)} />
            <StatCard label="Dibuat bulan ini" value={formatNumber(s.thisMonth)} />
            <StatCard label="Unit tercakup" value={formatNumber(s.unitsCovered)} />
            {s.totalBiaya !== undefined && <StatCard label="Total biaya perbaikan" value={`Rp ${formatRupiah(s.totalBiaya)}`} />}
            {form.statusOptions.map((option) => (
              <StatCard
                key={option.value}
                label={<StatusBadge value={option.value} label={option.label} />}
                value={formatNumber(s.byStatus.find((r) => r.value === option.value)?.count)}
                active={query.docStatus === option.value}
                onClick={() => statusFilter(option.value)}
              />
            ))}
            {s.byStatus.some((r) => r.value === 'kosong') && (
              <StatCard
                label="Status belum diisi"
                value={formatNumber(s.byStatus.find((r) => r.value === 'kosong').count)}
                active={query.docStatus === 'kosong'}
                onClick={() => statusFilter('kosong')}
              />
            )}
          </div>
          {s.total > 0 && (
            <div className="grid gap-3 lg:grid-cols-2">
              <BarList title="Dokumen per area" data={s.byArea} unit="dokumen" selected={query.area} onSelect={(area) => setQuery({ area })} />
              <BarList title="Dokumen per status unit" data={s.byUnitStatus} unit="dokumen" selected={query.status} onSelect={(status) => setQuery({ status })} />
            </div>
          )}
        </div>
      )}

      <section className="card mt-5">
        <div className="space-y-3 border-b border-slate-200 p-3">
          <Filters
            values={query}
            onChange={setQuery}
            searchPlaceholder="Cari nomor, nopol, rider…"
            withBrand
            extra={[{ key: 'docStatus', label: form.statusLabel, all: form.statusAll, options: [...form.statusOptions, { value: 'kosong', label: 'Belum diisi' }] }]}
          />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" icon={FileSpreadsheet} loading={exporting === 'filtered'} onClick={() => runDownload('filtered', `/forms/${form.key}/export.xlsx`, listParams)}>
              Export Excel (sesuai filter)
            </Button>
            <Button size="sm" icon={FileSpreadsheet} loading={exporting === 'all'} onClick={() => runDownload('all', `/forms/${form.key}/export.xlsx`, { all: 1 })}>
              Export semua
            </Button>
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
          onSort={sortBy}
          empty="Belum ada dokumen yang cocok."
          actions={(row) => <RowActions formKey={form.key} row={row} onDelete={remove} />}
        />
        <Pagination result={list.data} onPage={(p) => setQuery({ page: p })} onLimit={(l) => setQuery({ limit: l })} />
      </section>
    </>
  );
}

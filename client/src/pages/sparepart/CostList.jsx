// Daftar biaya sparepart dari input biaya dan baris perbaikan Form Pemeriksaan.
import { Eye, FileSpreadsheet, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatRupiah, formatTanggal } from '@fm/shared';
import { useDownload } from '../../components/actions.jsx';
import DataTable, { Pagination } from '../../components/DataTable.jsx';
import Filters from '../../components/Filters.jsx';
import { Button } from '../../components/ui.jsx';
import { useConfirm, useToast } from '../../context/feedback.jsx';
import { useFetch, useQueryState } from '../../hooks/index.js';
import { api } from '../../lib/api.js';
import CostStats from './CostStats.jsx';

export const fromInput = (row) => row.sumber === 'Input biaya';

const columns = [
  { key: 'plat', header: 'Nomor Polisi', primary: true, className: 'whitespace-nowrap font-medium', render: (r) => r.plat_no || '–' },
  { key: 'tanggal', header: 'Tanggal', render: (r) => formatTanggal(r.tanggal) },
  {
    key: 'nama',
    header: 'Sparepart / Komponen',
    render: (r) => (
      <>
        {r.nama || '–'}
        <span className="block text-xs text-muted">{[r.kode, r.kategori].filter(Boolean).join(' · ')}</span>
      </>
    ),
  },
  { key: 'qty', header: 'Jumlah', render: (r) => r.qty },
  { key: 'biaya', header: 'Biaya (Rp)', className: 'whitespace-nowrap', render: (r) => formatRupiah(r.biaya) },
  { key: 'mekanik', header: 'Mekanik', render: (r) => r.mekanik || '–' },
  {
    key: 'sumber',
    header: 'Sumber Data',
    render: (r) => (
      <>
        {r.sumber}
        <span className="block text-xs whitespace-nowrap text-muted">{r.ref}</span>
      </>
    ),
  },
];

export default function CostList() {
  const navigate = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();
  const [downloading, runDownload] = useDownload();
  const [query, setQuery] = useQueryState();
  const { q, dateFrom, dateTo, area, status, limit = '10', page = '1' } = query;
  const filters = { q, dateFrom, dateTo, area, status };
  const list = useFetch('/sparepart/transaksi', { ...filters, limit, page });
  const [version, setVersion] = useState(0); // memuat ulang kartu statistik setelah hapus
  const rows = list.data?.data.map((r, index) => ({ ...r, _id: `${r.docId}-${index}` }));

  const remove = async (row) => {
    const ok = await confirm({
      title: 'Hapus data biaya?',
      message: `Seluruh isi ${row.ref} (${row.plat_no}) akan dihapus permanen.`,
      confirmLabel: 'Hapus',
      danger: true,
    });
    if (!ok) return;
    try {
      const result = await api(`/sparepart/biaya/${row.docId}`, { method: 'DELETE' });
      toast.success(result.message);
      list.reload();
      setVersion((v) => v + 1);
    } catch (error) {
      toast.error(error.message);
    }
  };

  const actions = (row) => {
    const button = (label, icon, onClick, className = '') => (
      <Button variant="ghost" size="sm" icon={icon} title={label} aria-label={`${label} ${row.ref}`} className={`max-md:flex-1 ${className}`} onClick={onClick}>
        <span className="md:hidden">{label}</span>
      </Button>
    );
    if (!fromInput(row)) return button('Lihat form', Eye, () => navigate(`/form3/${row.docId}`));
    return (
      <>
        {button('Edit', Pencil, () => navigate(`/sparepart/biaya/${row.docId}`))}
        {button('Hapus', Trash2, () => remove(row), '!text-critical')}
      </>
    );
  };

  return (
    <div className="space-y-4">
      <CostStats key={version} filters={filters} />
      <section className="card">
        <div className="space-y-3 border-b border-slate-200 p-3">
          <Filters values={query} onChange={setQuery} searchPlaceholder="Cari nopol, sparepart, mekanik…" />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button size="sm" icon={FileSpreadsheet} loading={downloading === 'xlsx'} onClick={() => runDownload('xlsx', '/sparepart/transaksi/export.xlsx', filters)}>
              Export Excel (sesuai filter)
            </Button>
            {list.data && <p className="text-sm font-semibold">Total sesuai filter: Rp {formatRupiah(list.data.totalBiaya)}</p>}
          </div>
        </div>
        <DataTable columns={columns} rows={rows} loading={list.loading} error={list.error} onRetry={list.reload} actions={actions} empty="Belum ada biaya sparepart." />
        <Pagination result={list.data} onPage={(p) => setQuery({ page: p })} onLimit={(l) => setQuery({ limit: l })} />
      </section>
    </div>
  );
}

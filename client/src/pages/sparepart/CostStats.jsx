// Kartu dan grafik biaya sparepart; dipakai menu Sparepart Cost dan Dashboard.
import { formatRupiah } from '@fm/shared';
import BarList from '../../components/BarList.jsx';
import { ErrorBox, StatCard, formatNumber } from '../../components/ui.jsx';
import { useFetch } from '../../hooks/index.js';

const rupiah = (value) => `Rp ${formatRupiah(value)}`;

export default function CostStats({ filters }) {
  const { data, error, loading, reload } = useFetch('/sparepart/stats', filters);
  if (error) return <ErrorBox error={error} onRetry={reload} />;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label="Total biaya sparepart" value={data ? rupiah(data.total) : '…'} />
        <StatCard label="Item dicatat" value={data ? formatNumber(data.count) : '…'} />
        <StatCard label="Unit" value={data ? formatNumber(data.units) : '…'} note="Plat yang punya biaya" />
      </div>
      {data?.count > 0 && (
        <div className="grid gap-3 lg:grid-cols-2">
          <BarList title="Biaya per kategori" data={data.byCategory} format={rupiah} valueSpace="7rem" loading={loading} />
          <BarList title="Unit dengan biaya terbesar" data={data.byUnit} format={rupiah} valueSpace="7rem" loading={loading} />
        </div>
      )}
    </div>
  );
}

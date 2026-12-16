// Menu Sparepart Cost: biaya per unit dan daftar harga.
import { Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button, PageHeader, Segmented } from '../../components/ui.jsx';
import { useQueryState, useTitle } from '../../hooks/index.js';
import CostList from './CostList.jsx';
import PriceList from './PriceList.jsx';

const TABS = [
  { value: 'biaya', label: 'Biaya per Unit' },
  { value: 'harga', label: 'Daftar Harga' },
];

export default function Sparepart() {
  const navigate = useNavigate();
  const [query, setQuery] = useQueryState();
  const tab = query.tab === 'harga' ? 'harga' : 'biaya';
  useTitle('Sparepart Cost');

  return (
    <>
      <PageHeader title="Sparepart Cost" subtitle="Biaya sparepart per Nomor Polisi, termasuk perbaikan yang dicatat di Form Pemeriksaan.">
        <Button variant="primary" icon={Plus} onClick={() => navigate('/sparepart/biaya/baru')}>
          Input Biaya
        </Button>
      </PageHeader>
      <Segmented label="Tampilan" clearable={false} options={TABS} value={tab} onChange={(value) => setQuery({ tab: value === 'harga' ? 'harga' : '', q: '' })} className="mb-4" />
      {tab === 'harga' ? <PriceList /> : <CostList />}
    </>
  );
}

// Halaman awal pihak luar: pilih form. Tidak perlu login.
import { BatteryCharging, ChevronRight, ClipboardCheck, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FORMS } from '@fm/shared';
import { useTitle } from '../../hooks/index.js';
import PublicLayout from './PublicLayout.jsx';

const CHOICES = [
  { key: 'form1', icon: BatteryCharging, note: 'Baterai, charger, BPKB dan STNK. Siapkan foto tiap item.' },
  { key: 'form2', icon: Truck, note: 'Pengiriman unit. Siapkan foto tanda tangan dan stempel pengirim serta penerima.' },
  { key: 'form3', icon: ClipboardCheck, note: 'Pemeriksaan unit. Siapkan foto 5 sisi unit, komponen yang rusak, dan tanda tangan pemeriksa.' },
];

export default function PublicHome() {
  useTitle('Isi Form');
  return (
    <PublicLayout>
      <h1 className="text-xl font-semibold">Isi Form</h1>
      <p className="mt-0.5 text-sm text-muted">Pilih jenis form. Tidak perlu login. Semua isian dan foto wajib diisi.</p>
      <ul className="mt-4 space-y-3">
        {CHOICES.map(({ key, icon: Icon, note }) => (
          <li key={key}>
            <Link to={`/isi/${key}`} className="card flex items-center gap-4 p-4 outline-none hover:border-brand-500 focus-visible:ring-2 focus-visible:ring-brand-500">
              <span className="rounded-lg bg-brand-50 p-3 text-brand-600">
                <Icon className="size-6" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{FORMS[key].menu}</span>
                <span className="block text-sm text-muted">{note}</span>
              </span>
              <ChevronRight className="size-5 shrink-0 text-muted" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </PublicLayout>
  );
}

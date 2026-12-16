// Cek Unit di Dashboard: cari Nomor Polisi -> data unit yang diunggah, riwayat sparepart, dan dokumennya.
import { ChevronDown, Plus, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FORMS, IMPORT_COLUMNS, formatPlate, formatRupiah, formatTanggal, labelOf, plateKey } from '@fm/shared';
import { InfoList, SimpleTable } from '../forms/detail.jsx';
import { useFetch } from '../hooks/index.js';
import NopolAutocomplete from './NopolAutocomplete.jsx';
import { Button, ErrorBox, Spinner, StatusBadge } from './ui.jsx';

const MAIN_FIELDS = [
  'unit_brand',
  'unit_type',
  'unit_colour',
  'vin',
  'no_motor',
  'imei',
  'rider_name',
  'no_telepon',
  'area',
  'status',
  'category',
  'project',
];

const HEADERS = Object.fromEntries(IMPORT_COLUMNS.map((c) => [c.field, c]));
const TITLES = {
  unit_brand: 'Brand',
  unit_type: 'Tipe',
  unit_colour: 'Warna',
  vin: 'No. Rangka (VIN)',
  no_motor: 'No. Motor',
  imei: 'IMEI',
  rider_name: 'Nama Rider',
  no_telepon: 'No. Telepon',
  area: 'Area',
  status: 'Status Unit',
  category: 'Kategori',
  project: 'Project',
};

const show = (unit, field) => (HEADERS[field]?.type === 'date' ? formatTanggal(unit[field]) : unit[field]);

/** Semua kolom yang terisi dari file Excel yang diunggah. */
const uploaded = (unit) =>
  IMPORT_COLUMNS.filter((c) => c.field !== 'plat_no' && unit[c.field] !== undefined && unit[c.field] !== null && unit[c.field] !== '').map((c) => [
    c.header,
    String(show(unit, c.field)),
  ]);

function Result({ data, plate }) {
  const navigate = useNavigate();
  const { unit, sparepart, documents } = data;
  const all = unit ? uploaded(unit) : [];

  return (
    <div className="mt-4 space-y-4 border-t border-slate-200 pt-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-lg font-semibold">{unit?.plat_no ?? formatPlate(plate)}</p>
          <p className="text-sm text-muted">
            {unit ? [unit.unit_brand, unit.unit_type, unit.unit_colour].filter(Boolean).join(' · ') : 'Belum ada di data master unit.'}
          </p>
        </div>
        <Button variant="primary" size="sm" icon={Plus} onClick={() => navigate(`/sparepart/biaya/baru?plat=${encodeURIComponent(plateKey(plate))}`)}>
          Input biaya sparepart
        </Button>
      </div>

      {unit && (
        <>
          <InfoList className="grid-cols-2 sm:grid-cols-3 lg:grid-cols-4" items={MAIN_FIELDS.map((f) => [TITLES[f], show(unit, f)])} />
          <details className="group rounded-lg border border-slate-200">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium">
              Semua data unit yang diunggah ({all.length} kolom terisi)
              <ChevronDown className="size-4 text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="border-t border-slate-100 p-3">
              <InfoList className="grid-cols-2 sm:grid-cols-3 lg:grid-cols-4" items={all} />
            </div>
          </details>
        </>
      )}

      <div>
        <h3 className="mb-1 text-sm font-semibold">
          Riwayat sparepart · Rp {formatRupiah(sparepart.total)}{' '}
          <span className="font-normal text-muted">({sparepart.count} item)</span>
        </h3>
        <SimpleTable
          empty="Belum ada biaya sparepart untuk unit ini."
          head={['Tanggal', 'Sparepart', 'Jumlah', 'Biaya (Rp)', 'Mekanik', 'Sumber']}
          rows={sparepart.rows.map((r) => [
            formatTanggal(r.tanggal),
            r.nama,
            r.qty,
            formatRupiah(r.biaya),
            r.mekanik,
            <Link key="ref" className="whitespace-nowrap text-brand-600 hover:underline" to={r.sumber === 'Input biaya' ? `/sparepart/biaya/${r.docId}` : `/form3/${r.docId}`}>
              {r.ref}
            </Link>,
          ])}
        />
      </div>

      <div>
        <h3 className="mb-1 text-sm font-semibold">Dokumen form ({documents.length})</h3>
        {documents.length === 0 ? (
          <p className="text-sm text-muted">Belum ada dokumen untuk unit ini.</p>
        ) : (
          <ul className="divide-y divide-slate-100 text-sm">
            {documents.map((d) => (
              <li key={d._id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                <Link className="font-medium whitespace-nowrap text-brand-600 hover:underline" to={`/${d.form}/${d._id}`}>
                  {d.serialNo}
                </Link>
                <span>{FORMS[d.form].menu}</span>
                <span className="text-muted">{formatTanggal(d.effectiveDate)}</span>
                <StatusBadge value={d.docStatus} label={labelOf(FORMS[d.form].statusOptions, d.docStatus)} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default function UnitCheck({ plate, onPlate }) {
  const [text, setText] = useState(plate ? formatPlate(plate) : '');
  const { data, error, loading, settled, reload } = useFetch(plate ? '/units/info' : null, { plat: plate });
  useEffect(() => {
    setText(plate ? formatPlate(plate) : '');
  }, [plate]);

  const choose = (value) => {
    if (!plateKey(value)) return;
    setText(formatPlate(value));
    if (plateKey(value) === plateKey(plate)) reload();
    else onPlate(plateKey(value));
  };

  return (
    <section className="card p-4" aria-label="Cek Unit">
      <h2 className="text-base font-semibold">Cek Unit</h2>
      <p className="mb-2 text-sm text-muted">Cari Nomor Polisi untuk melihat data unit, riwayat sparepart, dan dokumennya.</p>
      <div className="flex flex-wrap gap-2">
        <div className="min-w-0 flex-1 basis-48">
          <NopolAutocomplete label="Cari unit" value={text} onChange={setText} onSelect={(unit) => choose(unit.plat_no)} onSubmitText={choose} />
        </div>
        <Button icon={Search} onClick={() => choose(text)}>
          Cek
        </Button>
        {plate && (
          <Button variant="ghost" icon={X} onClick={() => onPlate('')}>
            Tutup
          </Button>
        )}
      </div>
      {plate && error && (
        <div className="mt-3">
          <ErrorBox error={error} onRetry={reload} />
        </div>
      )}
      {plate && loading && !settled && (
        <div className="mt-3">
          <Spinner />
        </div>
      )}
      {plate && settled && data && <Result data={data} plate={plate} />}
    </section>
  );
}

// Form 2: Surat Jalan PT Blitz Electric Mobility dan PT Charged Tech Indonesia.
import { ChevronDown, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  PERUSAHAAN_PENERIMA,
  PERUSAHAAN_PENGIRIM,
  STATUS_SURAT,
  formatPlate,
  formatTanggal,
  labelOf,
  plateKey,
  toDateInput,
} from '@fm/shared';
import NopolAutocomplete from '../components/NopolAutocomplete.jsx';
import UnitHistory from '../components/UnitHistory.jsx';
import { Button, Choice, Field, Section, StatusBadge, TextInput } from '../components/ui.jsx';
import { useToast } from '../context/feedback.jsx';
import { strings, today } from './common.js';
import { InfoList, SimpleTable } from './detail.jsx';
import { snapshotUnit } from './unit.jsx';

const MAX_UNITS = 100;
const TEXT_KEYS = ['namaPengirim', 'namaPenerima', 'perusahaanAngkutan', 'namaPengemudi', 'noSim', 'noPolTruk', 'pendamping'];
const UNIT_EDIT = [
  ['plat_no', 'Nomor Polisi'],
  ['unit_brand', 'Brand'],
  ['unit_type', 'Tipe / Model'],
  ['unit_colour', 'Warna'],
  ['vin', 'No. Rangka (VIN)'],
  ['no_motor', 'No. Motor'],
  ['rider_name', 'Nama Rider'],
  ['area', 'Area'],
  ['status', 'Status Unit'],
];

function toState(doc) {
  return {
    docDate: doc ? toDateInput(doc.docDate) : today(),
    units: doc?.units ?? [],
    statusDokumen: doc ? (doc.statusDokumen ?? '') : 'draft',
    ...strings(doc, TEXT_KEYS),
  };
}

const unitSummary = (u) => [u.unit_brand, u.unit_type, u.unit_colour, u.rider_name].filter(Boolean).join(' · ');

/* ------------------------------------------------------------------- editor */

function UnitList({ value, set, update }) {
  const [query, setQuery] = useState('');
  const toast = useToast();

  const add = (unit) => {
    const key = plateKey(unit.plat_no);
    if (value.units.some((u) => plateKey(u.plat_no) === key)) toast.error(`${unit.plat_no} sudah ada di daftar.`);
    else if (value.units.length >= MAX_UNITS) toast.error(`Maksimal ${MAX_UNITS} unit per surat jalan.`);
    else update((v) => ({ ...v, units: [...v.units, unit] }));
    setQuery('');
  };
  const remove = (index) => update((v) => ({ ...v, units: v.units.filter((_, i) => i !== index) }));

  return (
    <Section
      title={`Daftar Unit (${value.units.length})`}
      description="Opsional. Bila diisi, dicetak sebagai halaman lampiran surat jalan."
    >
      <NopolAutocomplete
        label="Tambah unit berdasarkan nomor polisi"
        value={query}
        onChange={setQuery}
        onSelect={(master) => add(snapshotUnit(master))}
        onEnterText={(text) => add({ plat_no: formatPlate(text) })}
        placeholder="Cari nomor polisi untuk menambah unit"
      />
      <p className="mt-1 text-xs text-muted">Plat yang tidak ada di master bisa ditambahkan lewat pilihan "secara manual" di bawah daftar.</p>

      <ol className="mt-3 space-y-2">
        {value.units.map((unit, index) => (
          <li key={index} className="rounded-lg border border-slate-200 p-3">
            <div className="flex items-start gap-2">
              <span className="w-6 shrink-0 text-sm text-muted">{index + 1}.</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{unit.plat_no || 'Tanpa nomor polisi'}</p>
                <p className="text-xs break-words text-muted">{unitSummary(unit)}</p>
                <UnitHistory plate={unit.plat_no} compact />
              </div>
              <Button size="sm" variant="ghost" icon={Trash2} className="!text-critical" aria-label={`Hapus ${unit.plat_no} dari daftar`} onClick={() => remove(index)} />
            </div>
            <div className="mt-2 sm:pl-8">
              <TextInput value={unit.keterangan} onChange={(v) => set(['units', index, 'keterangan'], v)} placeholder="Keterangan (opsional)" aria-label={`Keterangan ${unit.plat_no}`} />
              <details className="group mt-2">
                <summary className="flex cursor-pointer list-none items-center gap-1 text-xs font-medium text-brand-600">
                  <ChevronDown className="size-3.5 transition-transform group-open:rotate-180" aria-hidden="true" />
                  Ubah data unit
                </summary>
                <div className="mt-2 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {UNIT_EDIT.map(([field, label]) => (
                    <Field key={field} label={label}>
                      <TextInput value={unit[field]} onChange={(v) => set(['units', index, field], v)} />
                    </Field>
                  ))}
                </div>
              </details>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}

function Editor({ value, set, update, serialNo }) {
  const input = (key, label, extra = {}) => (
    <Field label={label}>
      <TextInput value={value[key]} onChange={(v) => set([key], v)} {...extra} />
    </Field>
  );

  return (
    <>
      <Section title="Informasi Surat Jalan">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="No. Dokumen / Surat Jalan">
            <input className="control" value={serialNo ?? 'Otomatis saat disimpan'} disabled />
          </Field>
          {input('docDate', 'Tanggal Surat', { type: 'date' })}
          <div className="sm:col-span-2">
            <Choice label="Status Pengiriman" options={STATUS_SURAT} value={value.statusDokumen} onChange={(v) => set(['statusDokumen'], v)} />
            <p className="mt-1 text-xs text-muted">Hanya untuk pemantauan di aplikasi, tidak ikut dicetak.</p>
          </div>
        </div>
      </Section>

      <Section title="Pengirim & Penerima">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Perusahaan Pengirim">
            <input className="control" value={PERUSAHAAN_PENGIRIM} disabled />
          </Field>
          {input('namaPengirim', 'Nama Pengirim')}
          <Field label="Perusahaan Penerima">
            <input className="control" value={PERUSAHAAN_PENERIMA} disabled />
          </Field>
          {input('namaPenerima', 'Nama Penerima')}
        </div>
      </Section>

      <Section title="Pengangkutan">
        <div className="grid gap-3 sm:grid-cols-2">
          {input('perusahaanAngkutan', 'Perusahaan Angkutan')}
          {input('namaPengemudi', 'Nama Pengemudi')}
          {input('noSim', 'No. SIM', { inputMode: 'numeric' })}
          {input('noPolTruk', 'No. Pol Truk', { autoCapitalize: 'characters' })}
          {input('pendamping', 'Pendamping dari BLITZ')}
        </div>
      </Section>

      <UnitList value={value} set={set} update={update} />
    </>
  );
}

/* ------------------------------------------------------------------- detail */

function Detail({ doc }) {
  return (
    <>
      <Section title="Informasi Surat Jalan">
        <InfoList
          items={[
            ['No. Dokumen / Surat Jalan', doc.serialNo],
            ['Tanggal Surat', formatTanggal(doc.docDate)],
            ['Status Pengiriman', <StatusBadge key="s" value={doc.statusDokumen} label={labelOf(STATUS_SURAT, doc.statusDokumen)} />],
            ['Perusahaan Pengirim', PERUSAHAAN_PENGIRIM],
            ['Nama Pengirim', doc.namaPengirim],
            ['Perusahaan Penerima', PERUSAHAAN_PENERIMA],
            ['Nama Penerima', doc.namaPenerima],
            ['Perusahaan Angkutan', doc.perusahaanAngkutan],
            ['Nama Pengemudi', doc.namaPengemudi],
            ['No. SIM', doc.noSim],
            ['No. Pol Truk', doc.noPolTruk],
            ['Pendamping dari BLITZ', doc.pendamping],
          ]}
        />
      </Section>
      <Section title={`Daftar Unit (${doc.units?.length ?? 0})`}>
        <SimpleTable
          empty="Tidak ada unit."
          head={['No.', 'Nomor Polisi', 'Brand / Tipe', 'Warna', 'No. Rangka (VIN)', 'No. Motor', 'Rider', 'Area', 'Keterangan']}
          rows={(doc.units ?? []).map((u, i) => [
            i + 1,
            u.plat_no,
            [u.unit_brand, u.unit_type].filter(Boolean).join(' / '),
            u.unit_colour,
            u.vin,
            u.no_motor,
            u.rider_name,
            u.area,
            u.keterangan,
          ])}
        />
      </Section>
    </>
  );
}

const listColumns = [
  { key: 'jumlah', header: 'Jumlah Unit', render: (d) => d.units?.length ?? 0 },
  { key: 'penerima', header: 'Penerima', render: (d) => d.namaPenerima || '–' },
  { key: 'pengemudi', header: 'Pengemudi', render: (d) => d.namaPengemudi || '–' },
];

export default { toState, Editor, Detail, listColumns };

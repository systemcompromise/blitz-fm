// Form 3: Pemeriksaan, Pengiriman, dan Serah Terima Aset (Unit Kendaraan).
import { CheckCheck, Plus, Trash2 } from 'lucide-react';
import {
  ADA_TIDAK,
  FISIK_ITEMS,
  HASIL_PERIKSA,
  KELISTRIKAN_ITEMS,
  KODE_KERUSAKAN,
  KONDISI_KOMPONEN,
  LOKASI_TUJUAN_DEFAULT,
  TAMPAK_ITEMS,
  TINDAKAN,
  TIPE_UNIT_FORM3,
  YA_TIDAK,
  formatRupiah,
  formatTanggal,
  formatTanggalJam,
  labelOf,
  parseRupiah,
  toDateInput,
  toDateTimeInput,
} from '@fm/shared';
import CodeChips from '../components/CodeChips.jsx';
import PartPicker from '../components/PartPicker.jsx';
import { Button, Choice, Field, Section, Segmented, Select, StatusBadge, TextArea, TextInput } from '../components/ui.jsx';
import { useFetch } from '../hooks/index.js';
import { blank, now, strings } from './common.js';
import { InfoList, SimpleTable, UnitDetail } from './detail.jsx';
import { UnitSection, snapshotUnit } from './unit.jsx';

const TEXT_KEYS = ['docRef', 'lokasiAsal', 'odometer', 'stnkAsli', 'jumlahKunci', 'unitMenyala', 'rodaBerputar'];
const REPAIR_KEYS = ['komponen', 'tindakan', 'sumber', 'mekanik', 'paraf', 'kode', 'kategori', 'qty'];
let rowSequence = 0;
const rowId = () => ++rowSequence; // kunci React per baris; tidak ikut disimpan
const MAX_REPAIRS = 50;

const CHECKLISTS = [
  { field: 'fisik', title: 'Pemeriksaan Fisik', items: FISIK_ITEMS },
  { field: 'kelistrikan', title: 'Pemeriksaan Kelistrikan', items: KELISTRIKAN_ITEMS },
];

const emptyRepair = () => ({ rid: rowId(), tanggal: '', ...blank(REPAIR_KEYS), qty: '1', biaya: '' });

function toState(doc) {
  const checklist = (field, items) =>
    Object.fromEntries(items.map((i) => [i.key, strings(doc?.[field]?.[i.key], ['kondisi', 'catatan'])]));
  return {
    docDate: doc ? toDateTimeInput(doc.docDate) : now(),
    units: doc?.units ?? [],
    ...strings(doc, TEXT_KEYS),
    lokasiTujuan: doc ? (doc.lokasiTujuan ?? '') : LOKASI_TUJUAN_DEFAULT,
    ...Object.fromEntries(CHECKLISTS.map((c) => [c.field, checklist(c.field, c.items)])),
    perbaikan: (doc?.perbaikan ?? []).map((r) => ({
      rid: rowId(),
      tanggal: toDateInput(r.tanggal),
      ...strings(r, REPAIR_KEYS),
      biaya: formatRupiah(r.biaya),
    })),
    tampak: Object.fromEntries(TAMPAK_ITEMS.map((t) => [t.key, { kode: doc?.tampak?.[t.key]?.kode ?? [] }])),
    pemeriksa: { ...strings(doc?.pemeriksa, ['nama', 'jabatan']), waktu: toDateTimeInput(doc?.pemeriksa?.waktu) },
  };
}

const totalCost = (rows) => rows.reduce((sum, r) => sum + (parseRupiah(r.biaya) || 0), 0);

/* ------------------------------------------------------------------- editor */

function Checklist({ field, title, items, value, set, update }) {
  const answered = items.filter((i) => value[field][i.key].kondisi).length;
  const markAllGood = () =>
    update((v) => ({
      ...v,
      [field]: Object.fromEntries(
        items.map((i) => [i.key, { ...v[field][i.key], kondisi: v[field][i.key].kondisi || 'baik' }]),
      ),
    }));

  return (
    <Section
      title={title}
      description={`${answered} dari ${items.length} komponen diperiksa`}
      actions={
        <Button size="sm" icon={CheckCheck} onClick={markAllGood} disabled={answered === items.length}>
          Tandai sisanya Baik
        </Button>
      }
    >
      <datalist id="kode-kerusakan">
        {KODE_KERUSAKAN.map((k) => (
          <option key={k} value={k} />
        ))}
      </datalist>
      <ol className="divide-y divide-slate-100">
        {items.map((item, index) => {
          const answer = value[field][item.key];
          return (
            <li key={item.key} className="grid gap-2 py-3 lg:grid-cols-[minmax(0,1.2fr)_auto_minmax(0,1fr)] lg:items-center lg:gap-4">
              <span className="text-sm">
                <span className="text-muted">{index + 1}.</span> {item.label}
              </span>
              <Segmented label={item.label} className="w-full lg:w-auto" options={KONDISI_KOMPONEN} value={answer.kondisi} onChange={(v) => set([field, item.key, 'kondisi'], v)} />
              <input
                className="control"
                list="kode-kerusakan"
                placeholder="Catatan / kode kerusakan"
                aria-label={`Catatan ${item.label}`}
                value={answer.catatan}
                onChange={(e) => set([field, item.key, 'catatan'], e.target.value)}
              />
            </li>
          );
        })}
      </ol>
    </Section>
  );
}

function Repairs({ rows, unit, set, update }) {
  const parts = useFetch('/sparepart').data?.data ?? [];
  const add = () => update((v) => ({ ...v, perbaikan: [...v.perbaikan, { ...emptyRepair(), tanggal: now().slice(0, 10) }] }));
  const remove = (index) => update((v) => ({ ...v, perbaikan: v.perbaikan.filter((_, i) => i !== index) }));
  const patch = (index, changes) => update((v) => ({ ...v, perbaikan: v.perbaikan.map((r, i) => (i === index ? { ...r, ...changes } : r)) }));

  // Memilih part atau mengubah jumlah mengisi biaya = harga x jumlah (masih bisa diubah).
  const pick = (index, part) =>
    patch(index, {
      kode: part?.kode ?? '',
      kategori: part?.kategori ?? '',
      komponen: part?.nama ?? '',
      biaya: part ? formatRupiah(part.harga * (Number(rows[index].qty) || 1)) : '',
    });
  const changeQty = (index, qty) => {
    const part = parts.find((p) => p.kode === rows[index].kode);
    patch(index, { qty, ...(part && Number(qty) > 0 && { biaya: formatRupiah(part.harga * Number(qty)) }) });
  };

  return (
    <Section title="Riwayat Perbaikan & Penggantian" description={rows.length ? `Total biaya: Rp ${formatRupiah(totalCost(rows))}` : 'Belum ada perbaikan.'}>
      <div className="space-y-3">
        {rows.map((row, index) => {
          const change = (key) => (v) => set(['perbaikan', index, key], v);
          return (
            <fieldset key={row.rid} className="min-w-0 rounded-lg border border-slate-200 p-3">
              <legend className="px-1 text-sm font-semibold">Perbaikan {index + 1}</legend>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                <Field label="Tanggal">
                  <TextInput type="date" value={row.tanggal} onChange={change('tanggal')} />
                </Field>
                <div className="min-w-0 sm:col-span-2">
                  <span className="mb-1 block text-sm font-medium text-slate-700">Komponen / Sparepart</span>
                  <PartPicker parts={parts} unit={unit} kode={row.kode} name={row.komponen} onPick={(part) => pick(index, part)} onName={change('komponen')} />
                </div>
                <Field label="Jumlah">
                  <TextInput type="number" min="1" inputMode="numeric" value={row.qty} onChange={(v) => changeQty(index, v)} />
                </Field>
                <Field label="Tindakan">
                  <Select value={row.tindakan} onChange={change('tindakan')} placeholder="– pilih –" options={TINDAKAN.map((t) => ({ value: t, label: t }))} />
                </Field>
                <Field label="Sumber Sparepart">
                  <TextInput value={row.sumber} onChange={change('sumber')} />
                </Field>
                <Field label="Biaya (Rp)">
                  <TextInput value={row.biaya} onChange={change('biaya')} inputMode="numeric" onBlur={() => change('biaya')(formatRupiah(parseRupiah(row.biaya)))} />
                </Field>
                <Field label="Mekanik">
                  <TextInput value={row.mekanik} onChange={change('mekanik')} />
                </Field>
                <Field label="Paraf (inisial)">
                  <TextInput value={row.paraf} onChange={change('paraf')} maxLength={20} />
                </Field>
              </div>
              <div className="mt-2 text-right">
                <Button size="sm" variant="ghost" icon={Trash2} className="!text-critical" onClick={() => remove(index)}>
                  Hapus baris
                </Button>
              </div>
            </fieldset>
          );
        })}
      </div>
      <Button className={rows.length ? 'mt-3' : ''} icon={Plus} onClick={add} disabled={rows.length >= MAX_REPAIRS}>
        Tambah perbaikan
      </Button>
    </Section>
  );
}

function Editor({ value, set, update, serialNo }) {
  const unit = value.units[0] ?? {};
  const { data: letters } = useFetch('/forms/form2', { limit: 100, sort: 'createdAt', order: 'desc' });
  const kind = TIPE_UNIT_FORM3.find((t) => unit.unit_type?.toLowerCase().includes(t.toLowerCase())) ?? '';

  const input = (key, label, extra = {}) => (
    <Field label={label}>
      <TextInput value={value[key]} onChange={(v) => set([key], v)} {...extra} />
    </Field>
  );
  const choice = (key, label, options) => <Choice label={label} options={options} value={value[key]} onChange={(v) => set([key], v)} />;
  const checker = (key) => (v) => set(['pemeriksa', key], v);

  return (
    <>
      <Section title="Informasi Dokumen">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="No. Register Pemeriksaan">
            <input className="control" value={serialNo ?? 'Otomatis saat disimpan'} disabled />
          </Field>
          {input('docRef', 'No. Dokumen / Surat Jalan', { options: letters?.data.map((d) => d.serialNo), placeholder: 'Pilih atau ketik nomor' })}
          {input('docDate', 'Tanggal & Jam', { type: 'datetime-local' })}
          {input('lokasiAsal', 'Lokasi Asal')}
          <Field label="Lokasi Tujuan" className="sm:col-span-2">
            <TextArea rows={3} value={value.lokasiTujuan} onChange={(v) => set(['lokasiTujuan'], v)} />
          </Field>
        </div>
      </Section>

      <UnitSection
        unit={unit}
        onSelect={(master) => set(['units'], [snapshotUnit(master)])}
        onClear={() => set(['units'], [])}
        onField={(field, v) => set(['units', 0, field], v)}
      >
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <span className="mb-1 block text-sm font-medium text-slate-700">Tipe Kendaraan</span>
            <Segmented
              label="Tipe kendaraan"
              clearable={false}
              options={TIPE_UNIT_FORM3.map((t) => ({ value: t, label: t }))}
              value={kind}
              onChange={(t) => t !== kind && set(['units', 0, 'unit_type'], t)}
            />
          </div>
          {input('odometer', 'Odometer (km)', { inputMode: 'numeric' })}
          {choice('stnkAsli', 'STNK Asli', ADA_TIDAK)}
          {input('jumlahKunci', 'Jumlah Kunci', { inputMode: 'numeric' })}
          {choice('unitMenyala', 'Unit Menyala', YA_TIDAK)}
          {choice('rodaBerputar', 'Roda Berputar', YA_TIDAK)}
        </div>
      </UnitSection>

      {CHECKLISTS.map((list) => (
        <Checklist key={list.field} {...list} value={value} set={set} update={update} />
      ))}

      <Repairs rows={value.perbaikan} unit={unit} set={set} update={update} />

      <Section title="Kondisi Tampak Unit" description="Dicetak di bawah diagram pada halaman terakhir.">
        <div className="grid gap-3 sm:grid-cols-2">
          {TAMPAK_ITEMS.map(({ key, label }) => (
            <div key={key} className="min-w-0">
              <span className="mb-1 block text-sm font-medium text-slate-700">Tampak {label}</span>
              <CodeChips label={`Kondisi tampak ${label.toLowerCase()}`} value={value.tampak[key].kode} onChange={(codes) => set(['tampak', key, 'kode'], codes)} />
            </div>
          ))}
        </div>
      </Section>

      <Section title="Pemeriksa">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Nama">
            <TextInput value={value.pemeriksa.nama} onChange={checker('nama')} />
          </Field>
          <Field label="Jabatan">
            <TextInput value={value.pemeriksa.jabatan} onChange={checker('jabatan')} />
          </Field>
          <Field label="Waktu">
            <TextInput type="datetime-local" value={value.pemeriksa.waktu} onChange={checker('waktu')} />
          </Field>
        </div>
      </Section>
    </>
  );
}

/* ------------------------------------------------------------------- detail */

function Detail({ doc }) {
  return (
    <>
      <Section title="Informasi Dokumen">
        <InfoList
          items={[
            ['No. Register Pemeriksaan', doc.serialNo],
            ['No. Dokumen / Surat Jalan', doc.docRef],
            ['Tanggal & Jam', formatTanggalJam(doc.docDate)],
            ['Hasil Pemeriksaan', <StatusBadge key="h" value={doc.hasil} label={labelOf(HASIL_PERIKSA, doc.hasil)} />],
            ['Lokasi Asal', doc.lokasiAsal],
            ['Lokasi Tujuan', doc.lokasiTujuan],
          ]}
        />
      </Section>
      <UnitDetail unit={doc.units?.[0]} />
      <Section title="Kondisi Saat Serah Terima">
        <InfoList
          items={[
            ['Odometer (km)', doc.odometer],
            ['STNK Asli', labelOf(ADA_TIDAK, doc.stnkAsli)],
            ['Jumlah Kunci', doc.jumlahKunci],
            ['Unit Menyala', labelOf(YA_TIDAK, doc.unitMenyala)],
            ['Roda Berputar', labelOf(YA_TIDAK, doc.rodaBerputar)],
          ]}
        />
      </Section>
      {CHECKLISTS.map(({ field, title, items }) => (
        <Section key={field} title={title}>
          <SimpleTable
            head={['Komponen', 'Kondisi', 'Catatan']}
            rows={items.map((item) => {
              const answer = doc[field]?.[item.key] ?? {};
              return [
                item.label,
                <StatusBadge key="k" value={answer.kondisi} label={labelOf(KONDISI_KOMPONEN, answer.kondisi)} />,
                answer.catatan,
              ];
            })}
          />
        </Section>
      ))}
      <Section title="Riwayat Perbaikan & Penggantian" description={`Total biaya: Rp ${formatRupiah(doc.totalBiaya)}`}>
        <SimpleTable
          empty="Tidak ada perbaikan."
          head={['Tanggal', 'Komponen', 'Jumlah', 'Tindakan', 'Sumber', 'Biaya (Rp)', 'Mekanik', 'Paraf']}
          rows={(doc.perbaikan ?? []).map((r) => [formatTanggal(r.tanggal), r.komponen, r.qty, r.tindakan, r.sumber, formatRupiah(r.biaya), r.mekanik, r.paraf])}
        />
      </Section>
      <Section title="Kondisi Tampak Unit">
        <InfoList items={TAMPAK_ITEMS.map(({ key, label }) => [`Tampak ${label}`, doc.tampak?.[key]?.kode?.join(', ')])} />
      </Section>
      <Section title="Pemeriksa">
        <InfoList
          items={[
            ['Nama', doc.pemeriksa?.nama],
            ['Jabatan', doc.pemeriksa?.jabatan],
            ['Waktu', formatTanggalJam(doc.pemeriksa?.waktu)],
          ]}
        />
      </Section>
    </>
  );
}

const listColumns = [
  { key: 'asal', header: 'Lokasi Asal', render: (d) => d.lokasiAsal || '–' },
  { key: 'biaya', header: 'Biaya Perbaikan', render: (d) => (d.totalBiaya ? `Rp ${formatRupiah(d.totalBiaya)}` : '–') },
];

export default { toState, Editor, Detail, listColumns };

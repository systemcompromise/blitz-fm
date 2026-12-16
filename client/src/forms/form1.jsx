// Form 1: Kelengkapan (Baterai, Charger, BPKB, STNK).
import { FORM1_ITEMS, KESIMPULAN, KONDISI_DITERIMA, YA_TIDAK, formatTanggal, labelOf, toDateInput } from '@fm/shared';
import { Choice, Field, Section, Segmented, StatusBadge, TextInput } from '../components/ui.jsx';
import { blank, strings, today } from './common.js';
import { InfoList, SimpleTable, UnitDetail } from './detail.jsx';
import { UnitSection, snapshotUnit } from './unit.jsx';

const ITEM_KEYS = ['tipe', 'nomorSeri', 'adaDiList', 'kondisi', 'keterangan', 'noFoto', 'hilang'];
const BATTERIES = [
  ['baterai1', 1],
  ['baterai2', 2],
];

function toState(doc) {
  return {
    docDate: doc ? toDateInput(doc.docDate) : today(),
    pengisi: doc?.pengisi ?? '',
    units: doc?.units ?? [],
    items: Object.fromEntries(FORM1_ITEMS.map((i) => [i.key, doc ? strings(doc.items?.[i.key], ITEM_KEYS) : blank(ITEM_KEYS)])),
    kesimpulan: doc?.kesimpulan ?? '',
  };
}

/* ----------------------------------------------------- isi otomatis baterai */

const withUnit = (value, unit) => (!value ? '' : /[a-z]/i.test(value) ? value : `${value}${unit}`);

function batteryFromUnit(unit, number) {
  const serial = unit?.[`battery_id_${number}`] ?? '';
  const type = [unit?.battery_type, withUnit(unit?.voltage_v, 'V'), withUnit(unit?.capacity_ah, 'Ah')].filter(Boolean).join(' ');
  // Baterai 2 hanya diisi bila unit memang punya baterai kedua.
  return { tipe: number === 1 || serial ? type : '', nomorSeri: serial };
}

/** Isi baris baterai dari unit; isian yang sudah diketik sendiri tidak ditimpa. */
function applyBatteries(items, previousUnit, unit) {
  const next = { ...items };
  for (const [key, number] of BATTERIES) {
    const before = batteryFromUnit(previousUnit, number);
    const after = batteryFromUnit(unit, number);
    const row = { ...next[key] };
    for (const field of ['tipe', 'nomorSeri']) {
      if (!row[field] || row[field] === before[field]) row[field] = after[field];
    }
    next[key] = row;
  }
  return next;
}

/* ------------------------------------------------------------------- editor */

function Editor({ value, set, update, serialNo }) {
  const unit = value.units[0] ?? {};

  const selectUnit = (master) => {
    const snapshot = snapshotUnit(master);
    update((v) => ({ ...v, units: [snapshot], items: applyBatteries(v.items, v.units[0], snapshot) }));
  };
  const clearUnit = () => update((v) => ({ ...v, units: [], items: applyBatteries(v.items, v.units[0], null) }));

  return (
    <>
      <Section title="Informasi Dokumen">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="No. Dokumen">
            <input className="control" value={serialNo ?? 'Otomatis saat disimpan'} disabled />
          </Field>
          <Field label="Tanggal">
            <TextInput type="date" value={value.docDate} onChange={(v) => set(['docDate'], v)} />
          </Field>
          <Field label="Nama Pengisi">
            <TextInput value={value.pengisi} onChange={(v) => set(['pengisi'], v)} />
          </Field>
        </div>
      </Section>

      <UnitSection unit={unit} onSelect={selectUnit} onClear={clearUnit} onField={(field, v) => set(['units', 0, field], v)} />

      <Section title="Kelengkapan" description="Baris baterai terisi otomatis dari data unit.">
        <div className="grid gap-3 lg:grid-cols-2">
          {FORM1_ITEMS.map(({ key, label }) => {
            const item = value.items[key];
            const change = (field) => (v) => set(['items', key, field], v);
            return (
              <fieldset key={key} className="min-w-0 rounded-lg border border-slate-200 p-3">
                <legend className="px-1 text-sm font-semibold">{label}</legend>
                <label className="mb-2 flex cursor-pointer items-center gap-2 text-sm">
                  <input type="checkbox" className="size-4 accent-brand-600" checked={item.hilang === 'ya'} onChange={(e) => change('hilang')(e.target.checked ? 'ya' : '')} />
                  Tidak ada / hilang
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Tipe / Model">
                    <TextInput value={item.tipe} onChange={change('tipe')} />
                  </Field>
                  <Field label="Nomor Seri / ID Aset">
                    <TextInput value={item.nomorSeri} onChange={change('nomorSeri')} />
                  </Field>
                  <Choice label="Ada di List Charged?" options={YA_TIDAK} value={item.adaDiList} onChange={change('adaDiList')} />
                  <Choice
                    label="Kondisi Saat Diterima"
                    options={KONDISI_DITERIMA.map((o) => ({ value: o.value, label: o.value }))}
                    value={item.kondisi}
                    onChange={change('kondisi')}
                  />
                  <Field label="Keterangan">
                    <TextInput value={item.keterangan} onChange={change('keterangan')} />
                  </Field>
                  <Field label="No. Foto">
                    <TextInput value={item.noFoto} onChange={change('noFoto')} />
                  </Field>
                </div>
              </fieldset>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-muted">Kondisi: {KONDISI_DITERIMA.map((o) => o.label).join(', ')}.</p>
      </Section>

      <Section title="Kesimpulan Kondisi Unit (BAST)">
        <Segmented label="Kesimpulan kondisi unit" options={KESIMPULAN} value={value.kesimpulan} onChange={(v) => set(['kesimpulan'], v)} />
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
            ['No. Dokumen', doc.serialNo],
            ['Tanggal', formatTanggal(doc.docDate)],
            ['Nama Pengisi', doc.pengisi],
            ['Kesimpulan Kondisi', <StatusBadge key="s" value={doc.kesimpulan} label={labelOf(KESIMPULAN, doc.kesimpulan)} />],
          ]}
        />
      </Section>
      <UnitDetail unit={doc.units?.[0]} />
      <Section title="Kelengkapan">
        <SimpleTable
          head={['Jenis Aset', 'Tipe / Model', 'Nomor Seri / ID', 'Ada di List', 'Kondisi', 'Keterangan', 'No. Foto']}
          rows={FORM1_ITEMS.map(({ key, label }) => {
            const item = doc.items?.[key] ?? {};
            const condition = item.hilang === 'ya' ? 'Tidak ada / hilang' : item.kondisi;
            return [label, item.tipe, item.nomorSeri, labelOf(YA_TIDAK, item.adaDiList), condition, item.keterangan, item.noFoto];
          })}
        />
      </Section>
    </>
  );
}

const listColumns = [
  { key: 'rider', header: 'Rider', render: (d) => d.units?.[0]?.rider_name || '–' },
];

export default { toState, Editor, Detail, listColumns };

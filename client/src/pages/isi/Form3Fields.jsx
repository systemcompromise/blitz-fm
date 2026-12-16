// Pemeriksaan & Serah Terima (publik).
import { CheckCheck, Plus, Trash2 } from 'lucide-react';
import { useEffect } from 'react';
import {
  ADA_TIDAK,
  FISIK_ITEMS,
  KELISTRIKAN_ITEMS,
  KODE_KERUSAKAN,
  KONDISI_KOMPONEN,
  TAMPAK_ITEMS,
  TINDAKAN,
  TIPE_UNIT_FORM3,
  YA_TIDAK,
  butuhFoto,
  formatRupiah,
  parseRupiah,
} from '@fm/shared';
import CodeChips from '../../components/CodeChips.jsx';
import PartPicker from '../../components/PartPicker.jsx';
import { Button, Section, Segmented, Select } from '../../components/ui.jsx';
import { useFetch } from '../../hooks/index.js';
import { ErrorText, Photo, Pick, Plate, Text, Wrap, usePublicForm } from './fields.jsx';
import { newRepair } from './state.js';
import { useUnitFill } from './useUnitFill.js';

const MAX_REPAIRS = 50;
const CHECKLISTS = [
  { group: 'fisik', title: 'Pemeriksaan Fisik', items: FISIK_ITEMS },
  { group: 'kelistrikan', title: 'Pemeriksaan Kelistrikan', items: KELISTRIKAN_ITEMS },
];

function VehicleType() {
  const { data, set } = usePublicForm();
  const type = data.units[0].unit_type;
  const match = TIPE_UNIT_FORM3.find((t) => type.toLowerCase().includes(t.toLowerCase()));
  const names = type && !match ? [...TIPE_UNIT_FORM3, type] : TIPE_UNIT_FORM3;

  return (
    <Wrap path="units.0.unit_type" label="Tipe Kendaraan" as="div">
      <Segmented
        label="Tipe kendaraan"
        className="w-full"
        clearable={false}
        options={names.map((t) => ({ value: t, label: t }))}
        value={match ?? type}
        onChange={(v) => set('units.0.unit_type', v)}
      />
    </Wrap>
  );
}

function Checklist({ group, title, items }) {
  const { data, update } = usePublicForm();
  const answered = items.filter((i) => data[group][i.key].kondisi).length;
  const markRestGood = () =>
    update((v) => ({
      ...v,
      [group]: Object.fromEntries(items.map((i) => [i.key, { ...v[group][i.key], kondisi: v[group][i.key].kondisi || 'baik' }])),
    }));

  return (
    <Section
      title={title}
      description={`${answered} dari ${items.length} komponen diperiksa. Rusak / Tidak Ada wajib catatan dan foto.`}
      actions={
        <Button size="sm" icon={CheckCheck} onClick={markRestGood} disabled={answered === items.length}>
          Tandai sisanya Baik
        </Button>
      }
    >
      <ol className="divide-y divide-slate-100">
        {items.map((item, index) => {
          const path = `${group}.${item.key}`;
          return (
            <li key={item.key} className="space-y-2 py-3">
              <Pick path={`${path}.kondisi`} label={`${index + 1}. ${item.label}`} options={KONDISI_KOMPONEN} />
              {butuhFoto(data[group][item.key].kondisi) && (
                <div className="space-y-2 border-l-4 border-amber-200 pl-3">
                  <Text path={`${path}.catatan`} label="Catatan / kode kerusakan" options={KODE_KERUSAKAN} />
                  <Photo slot={`cek.${group}.${item.key}`} label={`Foto ${item.label}`} />
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </Section>
  );
}

function Repairs() {
  const { data, set, update, errors } = usePublicForm();
  const parts = useFetch(data.adaPerbaikan === 'ya' ? '/public/sparepart' : null).data?.data ?? [];
  const rows = data.perbaikan;
  const add = () => update((v) => ({ ...v, perbaikan: [...v.perbaikan, newRepair()] }));
  const remove = (rid) => update((v) => ({ ...v, perbaikan: v.perbaikan.filter((r) => r.rid !== rid) }));
  const patch = (rid, changes) => update((v) => ({ ...v, perbaikan: v.perbaikan.map((r) => (r.rid === rid ? { ...r, ...changes } : r)) }));

  // Pilih "Ya" langsung memunculkan baris pertama.
  useEffect(() => {
    if (data.adaPerbaikan === 'ya' && !data.perbaikan.length) add();
  }, [data.adaPerbaikan]);

  const cost = (kode, qty) => {
    const part = parts.find((p) => p.kode === kode);
    return part && Number(qty) > 0 ? formatRupiah(part.harga * Number(qty)) : null;
  };

  return (
    <Section title="Riwayat Perbaikan & Penggantian">
      <Pick path="adaPerbaikan" label="Ada perbaikan atau penggantian?" options={YA_TIDAK} />
      {data.adaPerbaikan === 'ya' && (
        <>
          <div className="mt-3 space-y-3">
            {rows.map((row, index) => {
              const path = `perbaikan.${index}`;
              return (
                <fieldset key={row.rid} className="min-w-0 rounded-lg border border-slate-200 p-3">
                  <legend className="px-1 text-sm font-semibold">Perbaikan {index + 1}</legend>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Wrap path={`${path}.komponen`} label="Komponen / Sparepart" as="div" className="sm:col-span-2">
                      <PartPicker
                        parts={parts}
                        unit={data.units[0]}
                        kode={row.kode}
                        name={row.komponen}
                        onPick={(part) =>
                          patch(row.rid, {
                            kode: part?.kode ?? '',
                            kategori: part?.kategori ?? '',
                            komponen: part?.nama ?? '',
                            biaya: part ? formatRupiah(part.harga * (Number(row.qty) || 1)) : '',
                          })
                        }
                        onName={(komponen) => patch(row.rid, { komponen })}
                      />
                    </Wrap>
                    <Text
                      path={`${path}.qty`}
                      label="Jumlah"
                      type="number"
                      min="1"
                      inputMode="numeric"
                      onChange={(e) => {
                        const biaya = cost(row.kode, e.target.value);
                        patch(row.rid, { qty: e.target.value, ...(biaya && { biaya }) });
                      }}
                    />
                    <Text path={`${path}.biaya`} label="Biaya (Rp)" inputMode="numeric" onBlur={() => set(`${path}.biaya`, formatRupiah(parseRupiah(row.biaya)))} />
                    <Text path={`${path}.tanggal`} label="Tanggal" type="date" />
                    <Wrap path={`${path}.tindakan`} label="Tindakan">
                      <Select value={row.tindakan} onChange={(v) => set(`${path}.tindakan`, v)} placeholder="– pilih –" options={TINDAKAN.map((t) => ({ value: t, label: t }))} />
                    </Wrap>
                    <Text path={`${path}.sumber`} label="Sumber Sparepart" />
                    <Text path={`${path}.mekanik`} label="Mekanik" />
                    <Text path={`${path}.paraf`} label="Paraf (inisial)" maxLength={20} />
                  </div>
                  <div className="mt-2 text-right">
                    <Button size="sm" variant="ghost" icon={Trash2} className="!text-critical" onClick={() => remove(row.rid)}>
                      Hapus baris {index + 1}
                    </Button>
                  </div>
                </fieldset>
              );
            })}
          </div>
          <Button className="mt-3" icon={Plus} onClick={add} disabled={rows.length >= MAX_REPAIRS}>
            Tambah perbaikan
          </Button>
          <ErrorText>{errors.perbaikan}</ErrorText>
        </>
      )}
    </Section>
  );
}

function Views() {
  const { data, set } = usePublicForm();
  return (
    <Section title="Kondisi Tampak Unit" description="Tiap sisi: pilih kondisinya (boleh lebih dari satu) dan unggah foto.">
      <div className="grid gap-3 sm:grid-cols-2">
        {TAMPAK_ITEMS.map(({ key, label }) => (
          <fieldset key={key} className="min-w-0 space-y-3 rounded-lg border border-slate-200 p-3">
            <legend className="px-1 text-sm font-semibold">Tampak {label}</legend>
            <img src={`/unit/unit-${key}.png`} alt={`Diagram unit tampak ${label.toLowerCase()}`} className="mx-auto h-28 max-w-full object-contain" />
            <Wrap path={`tampak.${key}.kode`} label="Kondisi sisi" as="div">
              <CodeChips label={`Kondisi tampak ${label.toLowerCase()}`} value={data.tampak[key].kode} onChange={(codes) => set(`tampak.${key}.kode`, codes)} />
            </Wrap>
            <Photo slot={`tampak.${key}`} label={`Foto tampak ${label.toLowerCase()}`} />
          </fieldset>
        ))}
      </div>
    </Section>
  );
}

export default function Form3Fields() {
  const fillFrom = useUnitFill();
  const { data } = usePublicForm();

  return (
    <>
      <Section title="Informasi Dokumen">
        <div className="grid gap-3 sm:grid-cols-2">
          <Text path="docRef" label="No. Dokumen / Surat Jalan" placeholder="mis. FM2/2026/12/0001" />
          <Text path="docDate" label="Tanggal & Jam" type="datetime-local" />
          <Text path="lokasiAsal" label="Lokasi Asal" />
          <Text path="lokasiTujuan" label="Lokasi Tujuan" multiline className="sm:col-span-2" />
        </div>
      </Section>

      <Section title="Unit">
        <div className="grid gap-3 sm:grid-cols-2">
          <Plate path="units.0.plat_no" onFound={fillFrom(data.units[0].rid)} />
          <VehicleType />
          <Text path="units.0.vin" label="No. Rangka (VIN)" autoCapitalize="characters" />
          <Text path="odometer" label="Odometer (km)" inputMode="numeric" />
          <Pick path="stnkAsli" label="STNK Asli" options={ADA_TIDAK} />
          <Text path="jumlahKunci" label="Jumlah Kunci" inputMode="numeric" />
          <Pick path="unitMenyala" label="Unit Menyala" options={YA_TIDAK} />
          <Pick path="rodaBerputar" label="Roda Berputar" options={YA_TIDAK} />
        </div>
      </Section>

      {CHECKLISTS.map((list) => (
        <Checklist key={list.group} {...list} />
      ))}

      <Repairs />
      <Views />

      <Section title="Pemeriksa">
        <div className="grid gap-3 sm:grid-cols-2">
          <Text path="pemeriksa.nama" label="Nama Lengkap" autoComplete="name" />
          <Text path="pemeriksa.jabatan" label="Jabatan" />
          <Text path="pemeriksa.waktu" label="Tanggal & Jam (WIB)" type="datetime-local" />
          <div className="sm:col-span-2">
            <Photo slot="ttd.pemeriksa" label="Tanda tangan & stempel Pemeriksa" hint="Foto tanda tangan beserta stempel di atas kertas." />
          </div>
        </div>
      </Section>
    </>
  );
}

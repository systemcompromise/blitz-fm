// Surat Jalan (publik): data pengiriman, daftar unit, dan foto tanda tangan + stempel kedua pihak.
import { Plus, Trash2 } from 'lucide-react';
import { PERUSAHAAN_PENERIMA, PERUSAHAAN_PENGIRIM } from '@fm/shared';
import { Button, Section } from '../../components/ui.jsx';
import { ErrorText, Photo, Plate, Text, usePublicForm } from './fields.jsx';
import { newUnit } from './state.js';
import { useUnitFill } from './useUnitFill.js';

const MAX_UNITS = 100;

const Fixed = ({ label, value }) => (
  <label className="block min-w-0">
    <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
    <input className="control" value={value} disabled />
  </label>
);

export default function Form2Fields() {
  const { data, update, errors } = usePublicForm();
  const fillFrom = useUnitFill();
  const add = () => update((v) => ({ ...v, units: [...v.units, newUnit()] }));
  const remove = (rid) => update((v) => ({ ...v, units: v.units.filter((u) => u.rid !== rid) }));

  return (
    <>
      <Section title="Informasi Surat Jalan">
        <div className="grid gap-3 sm:grid-cols-2">
          <Text path="docDate" label="Tanggal Surat" type="date" />
        </div>
      </Section>

      <Section title="Pengirim & Penerima">
        <div className="grid gap-3 sm:grid-cols-2">
          <Fixed label="Perusahaan Pengirim" value={PERUSAHAAN_PENGIRIM} />
          <Text path="namaPengirim" label="Nama Pengirim" />
          <Fixed label="Perusahaan Penerima" value={PERUSAHAAN_PENERIMA} />
          <Text path="namaPenerima" label="Nama Penerima" />
        </div>
      </Section>

      <Section title="Pengangkutan">
        <div className="grid gap-3 sm:grid-cols-2">
          <Text path="perusahaanAngkutan" label="Perusahaan Angkutan" />
          <Text path="namaPengemudi" label="Nama Pengemudi" />
          <Text path="noSim" label="No. SIM" inputMode="numeric" />
          <Text path="noPolTruk" label="No. Pol Truk" autoCapitalize="characters" />
          <Text path="pendamping" label="Pendamping dari BLITZ" />
        </div>
      </Section>

      <Section title={`Daftar Unit (${data.units.length})`} description="Ketik nomor polisi; tipe dan warna terisi otomatis bila unit terdaftar.">
        <ol className="space-y-3">
          {data.units.map((unit, index) => (
            <li key={unit.rid}>
              <fieldset className="min-w-0 rounded-lg border border-slate-200 p-3">
                <legend className="px-1 text-sm font-semibold">Unit {index + 1}</legend>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Plate path={`units.${index}.plat_no`} onFound={fillFrom(unit.rid)} />
                  <Text path={`units.${index}.unit_type`} label="Tipe / Model" />
                  <Text path={`units.${index}.unit_colour`} label="Warna" />
                </div>
                {data.units.length > 1 && (
                  <div className="mt-2 text-right">
                    <Button size="sm" variant="ghost" icon={Trash2} className="!text-critical" onClick={() => remove(unit.rid)}>
                      Hapus unit {index + 1}
                    </Button>
                  </div>
                )}
              </fieldset>
            </li>
          ))}
        </ol>
        <Button className="mt-3" icon={Plus} onClick={add} disabled={data.units.length >= MAX_UNITS}>
          Tambah unit
        </Button>
        <ErrorText>{errors.units}</ErrorText>
      </Section>

      <Section title="Tanda Tangan & Stempel" description="Foto tanda tangan beserta stempel perusahaan di atas kertas (wajib stempel).">
        <div className="grid gap-3 sm:grid-cols-2">
          <Photo slot="ttd.pengirim" label="Tanda tangan & stempel Pengirim" />
          <Photo slot="ttd.penerima" label="Tanda tangan & stempel Penerima" />
        </div>
      </Section>
    </>
  );
}

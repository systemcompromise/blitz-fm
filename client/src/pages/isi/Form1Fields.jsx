// Form Kelengkapan (publik): mengikuti tabel pada template Word, satu foto per item.
import { FORM1_ITEMS, KESIMPULAN, KONDISI_DITERIMA, YA_TIDAK } from '@fm/shared';
import { Section } from '../../components/ui.jsx';
import { Photo, Pick, Plate, Text, usePublicForm } from './fields.jsx';

const KONDISI = KONDISI_DITERIMA.map((o) => ({ value: o.value, label: o.value }));

export default function Form1Fields() {
  const { data, set } = usePublicForm();

  return (
    <>
      <Section title="Informasi">
        <div className="grid gap-3 sm:grid-cols-2">
          <Text path="docDate" label="Tanggal" type="date" />
          <Text path="pengisi" label="Nama Pengisi" autoComplete="name" />
          <div className="sm:col-span-2">
            <Plate path="units.0.plat_no" />
          </div>
        </div>
      </Section>

      {FORM1_ITEMS.map(({ key, label }) => {
        const missing = data.items[key].hilang === 'ya';
        const path = `items.${key}`;
        return (
          <Section
            key={key}
            title={label}
            actions={
              <label className="flex cursor-pointer items-center gap-2 py-1 text-sm">
                <input type="checkbox" className="size-4 accent-brand-600" checked={missing} onChange={(e) => set(`${path}.hilang`, e.target.checked ? 'ya' : '')} />
                Tidak ada / hilang
              </label>
            }
          >
            <div className="grid gap-3 sm:grid-cols-2">
              {!missing && (
                <>
                  <Text path={`${path}.tipe`} label="Tipe / Model" />
                  <Text path={`${path}.nomorSeri`} label="Nomor Seri / ID Aset" />
                </>
              )}
              <Pick path={`${path}.adaDiList`} label="Ada di List Charged?" options={YA_TIDAK} />
              {!missing && <Pick path={`${path}.kondisi`} label="Kondisi Saat Diterima" options={KONDISI} hint="SB = Sangat Baik, B = Baik, KB = Kurang Baik" />}
              <Text
                path={`${path}.keterangan`}
                label="Keterangan"
                className="sm:col-span-2"
                placeholder={missing ? 'Jelaskan mengapa tidak ada / hilang' : 'mis. lengkap dan sesuai'}
              />
              {!missing && (
                <div className="sm:col-span-2">
                  <Photo slot={`item.${key}`} label={`Foto ${label}`} />
                </div>
              )}
            </div>
          </Section>
        );
      })}

      <Section title="Kesimpulan Kondisi Unit (BAST)">
        <Pick path="kesimpulan" label="Kesimpulan" options={KESIMPULAN} />
      </Section>
    </>
  );
}

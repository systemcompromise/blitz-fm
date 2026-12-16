// Isian awal form publik.
import { FISIK_ITEMS, FORM1_ITEMS, KELISTRIKAN_ITEMS, LOKASI_TUJUAN_DEFAULT, TAMPAK_ITEMS } from '@fm/shared';
import { blank, now, today } from '../../forms/common.js';

/** ID acak; tidak memakai crypto.randomUUID karena tidak tersedia lewat HTTP biasa (jaringan lokal). */
export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');

export const newUnit = () => ({ rid: newId(), ...blank(['plat_no', 'unit_brand', 'unit_type', 'unit_colour']) });
export const newRepair = () => ({
  rid: newId(),
  tanggal: today(),
  ...blank(['kode', 'kategori', 'komponen', 'tindakan', 'sumber', 'biaya', 'mekanik', 'paraf']),
  qty: '1',
});

const answers = (items) => Object.fromEntries(items.map((i) => [i.key, blank(['kondisi', 'catatan'])]));

export const INITIAL = {
  form1: () => ({
    docDate: today(),
    pengisi: '',
    units: [newUnit()],
    items: Object.fromEntries(FORM1_ITEMS.map((i) => [i.key, blank(['hilang', 'tipe', 'nomorSeri', 'adaDiList', 'kondisi', 'keterangan'])])),
    kesimpulan: '',
  }),
  form2: () => ({
    docDate: today(),
    ...blank(['namaPengirim', 'namaPenerima', 'perusahaanAngkutan', 'namaPengemudi', 'noSim', 'noPolTruk', 'pendamping']),
    units: [newUnit()],
  }),
  form3: () => ({
    ...blank(['docRef', 'lokasiAsal', 'odometer', 'stnkAsli', 'jumlahKunci', 'unitMenyala', 'rodaBerputar', 'adaPerbaikan']),
    docDate: now(),
    lokasiTujuan: LOKASI_TUJUAN_DEFAULT,
    units: [{ ...newUnit(), vin: '' }],
    fisik: answers(FISIK_ITEMS),
    kelistrikan: answers(KELISTRIKAN_ITEMS),
    perbaikan: [],
    tampak: Object.fromEntries(TAMPAK_ITEMS.map((t) => [t.key, { kode: [] }])),
    pemeriksa: { nama: '', jabatan: '', waktu: now() },
  }),
};

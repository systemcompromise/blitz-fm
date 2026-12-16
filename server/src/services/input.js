// Mengubah body request menjadi data dokumen. Hanya field yang dikenal yang dipakai;
// nomor seri dan field hasil hitungan tidak bisa dikirim dari client.
import {
  FISIK_ITEMS,
  FORM1_ITEMS,
  FORMS,
  KELISTRIKAN_ITEMS,
  KODE_TAMPAK,
  TAMPAK_ITEMS,
  TANPA_KERUSAKAN,
  UNIT_FIELDS,
} from '@fm/shared';
import { dateOnly, dateTimeWib, parseRupiah, str } from '../utils/parse.js';

const MAX_UNITS = 100;
const MAX_REPAIRS = 50;

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const obj = (v) => (isObject(v) ? v : {});
const list = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);
const pick = (source, keys) => Object.fromEntries(keys.map((k) => [k, str(obj(source)[k])]));
const hasValue = (row) => Object.values(row).some((v) => v !== '' && v !== null);
const positive = (v) => (Number(str(v)) > 0 ? Number(str(v)) : null);

const UNIT_KEYS = [...UNIT_FIELDS.map((f) => f.field), 'keterangan'];
const ITEM_KEYS = ['tipe', 'nomorSeri', 'adaDiList', 'kondisi', 'keterangan', 'noFoto', 'hilang'];

const checklist = (source, items) =>
  Object.fromEntries(items.map((i) => [i.key, pick(obj(source)[i.key], ['kondisi', 'catatan'])]));

/** Kode kondisi satu sisi; "tidak ada kerusakan" tidak digabung dengan kode lain. */
function sideCodes(source) {
  const codes = KODE_TAMPAK.filter((code) => list(obj(source).kode, KODE_TAMPAK.length * 2).includes(code));
  return codes.length > 1 ? codes.filter((code) => code !== TANPA_KERUSAKAN) : codes;
}

const builders = {
  form1: {
    docDate: (v) => dateOnly(v),
    items: (v) => Object.fromEntries(FORM1_ITEMS.map((i) => [i.key, pick(obj(v)[i.key], ITEM_KEYS)])),
    kesimpulan: str,
    pengisi: str,
  },
  form2: {
    docDate: (v) => dateOnly(v),
    namaPengirim: str,
    namaPenerima: str,
    perusahaanAngkutan: str,
    namaPengemudi: str,
    noSim: str,
    noPolTruk: str,
    pendamping: str,
    statusDokumen: str,
  },
  form3: {
    docDate: (v) => dateTimeWib(v),
    docRef: str,
    lokasiAsal: str,
    lokasiTujuan: str,
    odometer: str,
    stnkAsli: str,
    jumlahKunci: str,
    unitMenyala: str,
    rodaBerputar: str,
    fisik: (v) => checklist(v, FISIK_ITEMS),
    kelistrikan: (v) => checklist(v, KELISTRIKAN_ITEMS),
    perbaikan: (v) =>
      list(v, MAX_REPAIRS)
        .map((row) => ({
          ...pick(row, ['komponen', 'tindakan', 'sumber', 'mekanik', 'paraf', 'kode', 'kategori']),
          qty: positive(obj(row).qty),
          tanggal: dateOnly(obj(row).tanggal),
          biaya: parseRupiah(obj(row).biaya),
        }))
        .filter(hasValue),
    tampak: (v) => Object.fromEntries(TAMPAK_ITEMS.map((t) => [t.key, { kode: sideCodes(obj(v)[t.key]) }])),
    pemeriksa: (v) => ({ ...pick(v, ['nama', 'jabatan']), waktu: dateTimeWib(obj(v).waktu) }),
  },
};

export function toDocument(formKey, body) {
  const source = obj(body);
  const data = {};
  for (const [field, convert] of Object.entries(builders[formKey])) {
    if (Object.hasOwn(source, field)) data[field] = convert(source[field]);
  }
  if (Object.hasOwn(source, 'units')) {
    const units = list(source.units, MAX_UNITS).map((u) => pick(u, UNIT_KEYS)).filter(hasValue);
    data.units = FORMS[formKey].multiUnit ? units : units.slice(0, 1);
  }
  return data;
}

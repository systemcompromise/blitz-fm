import mongoose from 'mongoose';
import {
  FISIK_ITEMS,
  FORM1_ITEMS,
  KELISTRIKAN_ITEMS,
  KODE_TAMPAK,
  LOKASI_TUJUAN_DEFAULT,
  TAMPAK_ITEMS,
  TANPA_KERUSAKAN,
  UNIT_FIELDS,
  formatPlate,
  plateKey,
} from '@fm/shared';

const { Schema } = mongoose;

const text = { type: String, default: '' };
const choice = (...values) => ({ type: String, default: '', enum: ['', ...values] });
const sub = (definition) => new Schema(definition, { _id: false, minimize: false });
const nested = (schema) => ({ type: schema, default: () => ({}) });

// Salinan data unit di dalam dokumen (tetap bisa diedit tanpa mengubah master).
const unitSchema = sub({
  ...Object.fromEntries(UNIT_FIELDS.map((f) => [f.field, text])),
  plat_key: text,
  keterangan: text,
});

const baseFields = {
  serialNo: { type: String, required: true, unique: true, immutable: true },
  docDate: { type: Date, default: null },
  effectiveDate: { type: Date },
  units: { type: [unitSchema], default: [] },
  createdBy: text,
  // Penanda kiriman form publik; mencegah kiriman ganda bila tombol Kirim diulang.
  submissionId: text,
};

function buildSchema(fields, collection) {
  const schema = new Schema({ ...baseFields, ...fields }, { timestamps: true, minimize: false, collection });

  schema.pre('validate', function normalize() {
    for (const unit of this.units) {
      unit.plat_key = plateKey(unit.plat_no);
      unit.plat_no = formatPlate(unit.plat_no);
    }
    this.effectiveDate = this.docDate || this.createdAt || new Date();
  });

  schema.index({ effectiveDate: -1 });
  schema.index({ createdAt: -1 });
  schema.index({ 'units.plat_key': 1 });
  schema.index({ 'units.area': 1 });
  schema.index({ 'units.status': 1 });
  schema.index({ submissionId: 1 }, { unique: true, partialFilterExpression: { submissionId: { $gt: '' } } });
  return schema;
}

/* ------------------------------------------------------------------ Form 1 */

const itemSchema = sub({
  tipe: text,
  nomorSeri: text,
  adaDiList: choice('ya', 'tidak'),
  kondisi: choice('SB', 'B', 'KB'),
  keterangan: text,
  noFoto: text,
  hilang: choice('ya'),
});

const form1Schema = buildSchema(
  {
    items: nested(sub(Object.fromEntries(FORM1_ITEMS.map((i) => [i.key, nested(itemSchema)])))),
    kesimpulan: choice('layak', 'perbaikan', 'rusak'),
    pengisi: text,
  },
  'form_kelengkapan',
);

/* ------------------------------------------------------------------ Form 2 */

const form2Schema = buildSchema(
  {
    namaPengirim: text,
    namaPenerima: text,
    perusahaanAngkutan: text,
    namaPengemudi: text,
    noSim: text,
    noPolTruk: text,
    pendamping: text,
    statusDokumen: choice('draft', 'dikirim', 'diterima'),
  },
  'form_surat_jalan',
);

/* ------------------------------------------------------------------ Form 3 */

const checkSchema = sub({ kondisi: choice('baik', 'rusak', 'tidak_ada'), catatan: text });
const checklist = (items) => nested(sub(Object.fromEntries(items.map((i) => [i.key, nested(checkSchema)]))));

const repairSchema = sub({
  tanggal: { type: Date, default: null },
  komponen: text,
  tindakan: choice('Ganti', 'Perbaiki'),
  sumber: text,
  biaya: { type: Number, default: null },
  mekanik: text,
  paraf: text,
  // Terisi bila komponen dipilih dari daftar harga sparepart.
  kode: text,
  kategori: text,
  qty: { type: Number, default: null, min: 0 },
});

// Kode kondisi per sisi unit (diagram halaman terakhir template).
const sideSchema = sub({ kode: { type: [{ type: String, enum: KODE_TAMPAK }], default: [] } });
const sides = nested(sub(Object.fromEntries(TAMPAK_ITEMS.map((t) => [t.key, nested(sideSchema)]))));

const form3Schema = buildSchema(
  {
    docRef: text,
    lokasiAsal: text,
    lokasiTujuan: { type: String, default: LOKASI_TUJUAN_DEFAULT },
    odometer: text,
    stnkAsli: choice('ada', 'tidak'),
    jumlahKunci: text,
    unitMenyala: choice('ya', 'tidak'),
    rodaBerputar: choice('ya', 'tidak'),
    fisik: checklist(FISIK_ITEMS),
    kelistrikan: checklist(KELISTRIKAN_ITEMS),
    perbaikan: { type: [repairSchema], default: [] },
    tampak: sides,
    pemeriksa: nested(sub({ nama: text, jabatan: text, waktu: { type: Date, default: null } })),
    // Dihitung otomatis, dipakai untuk filter dan statistik.
    hasil: choice('baik', 'ada_kerusakan', 'belum'),
    totalBiaya: { type: Number, default: 0 },
  },
  'form_pemeriksaan',
);

form3Schema.pre('validate', function summarize() {
  const answers = [
    ...FISIK_ITEMS.map((i) => this.fisik?.[i.key]?.kondisi),
    ...KELISTRIKAN_ITEMS.map((i) => this.kelistrikan?.[i.key]?.kondisi),
  ].filter(Boolean);
  const marks = TAMPAK_ITEMS.flatMap((t) => [...(this.tampak?.[t.key]?.kode ?? [])]);
  if (answers.some((a) => a !== 'baik') || marks.some((m) => m !== TANPA_KERUSAKAN)) this.hasil = 'ada_kerusakan';
  else this.hasil = answers.length || marks.length ? 'baik' : 'belum';
  this.totalBiaya = this.perbaikan.reduce((sum, row) => sum + (row.biaya || 0), 0);
});

export const Form1 = mongoose.model('Form1', form1Schema);
export const Form2 = mongoose.model('Form2', form2Schema);
export const Form3 = mongoose.model('Form3', form3Schema);

export const FORM_MODELS = { form1: Form1, form2: Form2, form3: Form3 };

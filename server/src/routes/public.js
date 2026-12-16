// API TANPA LOGIN untuk pihak luar: cek plat dan kirim form. Tidak ada endpoint untuk membaca dokumen.
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import mongoose from 'mongoose';
import {
  FORMS,
  FORM1_ITEMS,
  SUMBER_PUBLIK,
  UNIT_FIELDS,
  plateKey,
  requiredPhotoSlots,
  validatePublic,
} from '@fm/shared';
import { HttpError, notFoundApi } from '../middleware/errors.js';
import { FORM_MODELS } from '../models/forms.js';
import { Unit } from '../models/Unit.js';
import { Sparepart } from '../models/Sparepart.js';
import { toDocument } from '../services/input.js';
import { deletePhotos, insertPhotos, photoUpload, toPhoto } from '../services/photos.js';
import { createWithSerial } from '../services/serial.js';
import { str } from '../utils/parse.js';

const MAX_BODY_BYTE = 30 * 1024 * 1024;
const MAX_TEXT = 500;

const limiter = (limit, message) =>
  rateLimit({ windowMs: 15 * 60 * 1000, limit, standardHeaders: 'draft-8', legacyHeaders: false, message: { message } });
const lookupLimiter = limiter(120, 'Terlalu banyak pencarian. Coba lagi dalam 15 menit.');
const submitLimiter = limiter(30, 'Terlalu banyak kiriman dari jaringan ini. Coba lagi dalam 15 menit.');

export const publicRouter = Router();

/**
 * Hanya plat yang sama persis, dan hanya data yang memang terlihat pada badan unit.
 * Data rider (nama, NIK, telepon, dll.) tidak pernah dikirim ke publik.
 */
publicRouter.get('/unit', lookupLimiter, async (req, res) => {
  const key = plateKey(str(req.query.plat)).slice(0, 15);
  const unit = key ? await Unit.findOne({ plat_key: key }).select('unit_brand unit_type unit_colour -_id').lean() : null;
  res.json({ unit });
});

/** Daftar harga untuk baris perbaikan Form Pemeriksaan. */
publicRouter.get('/sparepart', lookupLimiter, async (req, res) => {
  res.json({ data: await Sparepart.find().sort({ kategori: 1, nama: 1 }).select('kode kategori nama harga -_id').lean() });
});

/* ------------------------------------------------------------------- kirim */

// Ditolak sebelum dibaca ke memori.
function limitBody(req, res, next) {
  const length = Number(req.headers['content-length']);
  if (!Number.isFinite(length)) return next(new HttpError(411, 'Kiriman tidak bisa dibaca.'));
  if (length > MAX_BODY_BYTE) return next(new HttpError(413, 'Total ukuran foto terlalu besar.'));
  return next();
}

const clamp = (value) => {
  if (typeof value === 'string') return value.slice(0, MAX_TEXT);
  if (Array.isArray(value)) return value.map(clamp);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, clamp(v)]));
  return value;
};

function parseData(text) {
  try {
    const data = JSON.parse(text);
    if (data && typeof data === 'object' && !Array.isArray(data)) return clamp(data);
  } catch {
    // ditangani di bawah
  }
  throw new HttpError(400, 'Format data tidak valid.');
}

function readPhotos(formKey, files = []) {
  const photos = files.map((file) => toPhoto(formKey, file.fieldname.replace(/^foto:/, ''), file));
  if (new Set(photos.map((p) => p.slot)).size !== photos.length) throw new HttpError(400, 'Satu tempat hanya boleh satu foto.');
  return photos;
}

/** Buang isian yang tersembunyi di layar (mis. catatan komponen yang akhirnya "Baik"). */
function tidy(formKey, data, raw) {
  if (formKey === 'form1') {
    for (const { key } of FORM1_ITEMS) {
      const item = data.items?.[key];
      if (item?.hilang === 'ya') Object.assign(item, { tipe: '', nomorSeri: '', kondisi: '' });
    }
  }
  if (formKey === 'form2') delete data.statusDokumen; // status hanya diatur admin
  if (formKey === 'form3') {
    for (const answer of [...Object.values(data.fisik ?? {}), ...Object.values(data.kelistrikan ?? {})]) {
      if (answer.kondisi === 'baik') answer.catatan = '';
    }
    if (str(raw.adaPerbaikan) !== 'ya') data.perbaikan = [];
  }
  return data;
}

/** Nama dan kategori baris perbaikan mengikuti daftar harga, bukan kiriman pengirim. */
async function fromPriceList(rows = []) {
  const parts = await Sparepart.find({ kode: { $in: rows.map((r) => r.kode).filter(Boolean) } }).lean();
  const byKode = new Map(parts.map((p) => [p.kode, p]));
  return rows.map((row) => {
    const part = byKode.get(row.kode);
    return part ? { ...row, komponen: part.nama, kategori: part.kategori } : { ...row, kode: '', kategori: '' };
  });
}

/** Lengkapi data unit dari master (VIN, rider, area, dll.) untuk dilihat admin. Isian pengirim tidak ditimpa. */
const fromMaster = (units = []) =>
  Promise.all(
    units.map(async (unit) => {
      const key = plateKey(unit.plat_no);
      const master = key ? await Unit.findOne({ plat_key: key }).lean() : null;
      const merged = { ...unit };
      if (master) {
        for (const { field } of UNIT_FIELDS) if (!merged[field] && master[field]) merged[field] = String(master[field]);
      }
      return merged;
    }),
  );

publicRouter.post('/forms/:formKey', submitLimiter, limitBody, photoUpload.any(), async (req, res) => {
  const { formKey } = req.params;
  if (!Object.hasOwn(FORMS, formKey)) throw new HttpError(404, 'Form tidak ditemukan.');
  const Model = FORM_MODELS[formKey];
  const raw = parseData(req.body?.data);

  const submissionId = /^[A-Za-z0-9-]{8,64}$/.test(str(raw.submissionId)) ? str(raw.submissionId) : '';
  const sent = () => (submissionId ? Model.findOne({ submissionId }).select('serialNo').lean() : null);
  const before = await sent();
  if (before) return res.json({ serialNo: before.serialNo });

  const data = tidy(formKey, toDocument(formKey, raw), raw);
  if (data.perbaikan) data.perbaikan = await fromPriceList(data.perbaikan);
  const wanted = new Set(requiredPhotoSlots(formKey, data).map((s) => s.slot));
  const photos = readPhotos(formKey, req.files).filter((p) => wanted.has(p.slot));
  const errors = validatePublic(formKey, { ...data, adaPerbaikan: str(raw.adaPerbaikan) }, (slot) =>
    photos.some((p) => p.slot === slot),
  );
  if (Object.keys(errors).length) throw new HttpError(400, 'Masih ada isian atau foto yang belum lengkap.', errors);

  // Foto disimpan lebih dulu supaya dokumen tidak pernah terlihat tanpa fotonya.
  const _id = new mongoose.Types.ObjectId();
  try {
    await insertPhotos(_id, photos);
    const doc = await createWithSerial(Model, FORMS[formKey].prefix, {
      ...data,
      units: await fromMaster(data.units),
      _id,
      createdBy: SUMBER_PUBLIK,
      submissionId,
    });
    return res.status(201).json({ serialNo: doc.serialNo });
  } catch (err) {
    await deletePhotos(_id);
    // Dua kiriman kembar yang datang bersamaan: yang kalah mendapat nomor yang sudah tersimpan.
    const winner = err.code === 11000 ? await sent() : null;
    if (winner) return res.json({ serialNo: winner.serialNo });
    throw err;
  }
});

publicRouter.use(notFoundApi);

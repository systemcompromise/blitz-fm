// Foto form: pemeriksaan file, simpan, baca, dan hapus.
import multer from 'multer';
import { FOTO_MAKS_BYTE, photoSlots } from '@fm/shared';
import { HttpError } from '../middleware/errors.js';
import { Photo } from '../models/Photo.js';

const MAX_FILES = 40;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
// Penanda "start of frame" JPEG (C4, C8, CC bukan SOF).
const isStartOfFrame = (marker) => marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);

function jpegSize(buffer) {
  let i = 2;
  while (i + 9 < buffer.length) {
    if (buffer[i] !== 0xff) return null;
    const marker = buffer[i + 1];
    if (marker === 0xff) i += 1;
    else if (isStartOfFrame(marker)) return { height: buffer.readUInt16BE(i + 5), width: buffer.readUInt16BE(i + 7) };
    else i += 2 + buffer.readUInt16BE(i + 2);
  }
  return null;
}

/** Jenis dan ukuran dibaca dari isi file, bukan dari nama atau header kiriman. Null bila bukan JPG/PNG. */
export function readImage(buffer) {
  let info = null;
  if (buffer.length > 24 && buffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
    info = { contentType: 'image/png', width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  } else if (buffer.length > 4 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    const size = jpegSize(buffer);
    info = size && { contentType: 'image/jpeg', ...size };
  }
  return info?.width > 0 && info.height > 0 ? info : null;
}

export const photoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: FOTO_MAKS_BYTE, files: MAX_FILES, fields: 5, fieldSize: 200 * 1024 },
});

/** Ubah satu file unggahan menjadi data foto untuk tempat `slot`. */
export function toPhoto(formKey, slot, file) {
  if (!photoSlots(formKey).some((s) => s.slot === slot)) throw new HttpError(400, 'Tempat foto tidak dikenal.');
  const info = readImage(file.buffer);
  if (!info) throw new HttpError(400, 'Foto harus berupa gambar JPG atau PNG.');
  return { formKey, slot, ...info, size: file.buffer.length, data: file.buffer };
}

export const insertPhotos = (docId, photos) => (photos.length ? Photo.insertMany(photos.map((p) => ({ ...p, docId }))) : []);

/** Simpan / ganti foto pada satu tempat. */
export const replacePhoto = (docId, photo) =>
  Photo.findOneAndUpdate({ docId, slot: photo.slot }, { ...photo, docId }, { upsert: true, returnDocument: 'after' }).select('-data');

/** Tanpa isi gambar, untuk daftar di halaman detail. */
export const listPhotos = (docId) => Photo.find({ docId }).select('-data').lean();

// Query lean mengembalikan isi file sebagai BSON Binary, bukan Buffer.
const toBuffer = (data) => (Buffer.isBuffer(data) ? data : Buffer.from(data.value()));

/** Dengan isi gambar, untuk cetak. */
export const loadPhotos = async (docId) => (await Photo.find({ docId }).lean()).map((p) => ({ ...p, data: toBuffer(p.data) }));

export const findPhoto = async (docId, photoId) => {
  const photo = await Photo.findOne({ _id: photoId, docId }).lean();
  return photo && { ...photo, data: toBuffer(photo.data) };
};

export const deletePhotos = (docId) => Photo.deleteMany({ docId });

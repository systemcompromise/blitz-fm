import { toDateInput } from '@fm/shared';
import { Counter } from '../models/Counter.js';

const MAX_ATTEMPTS = 5;

/** Periode nomor seri mengikuti tanggal WIB saat dokumen dibuat. */
function periodOf(prefix, date) {
  const [year, month] = toDateInput(date).split('-');
  return { id: `${prefix}:${year}:${month}`, head: `${prefix}/${year}/${month}/` };
}

/** $inc atomik: dua permintaan bersamaan tidak mungkin mendapat angka yang sama. */
async function increment(id) {
  const options = { upsert: true, returnDocument: 'after' };
  try {
    return await Counter.findOneAndUpdate({ _id: id }, { $inc: { seq: 1 } }, options);
  } catch (err) {
    // Dua upsert pertama yang berbarengan: dokumen sudah dibuat pihak lain, ulangi.
    if (err.code !== 11000) throw err;
    return Counter.findOneAndUpdate({ _id: id }, { $inc: { seq: 1 } }, options);
  }
}

export async function nextSerial(prefix, date = new Date()) {
  const { id, head } = periodOf(prefix, date);
  const counter = await increment(id);
  return head + String(counter.seq).padStart(4, '0');
}

/** Bila counter tertinggal (mis. hasil restore database), majukan ke nomor tertinggi yang ada. */
async function syncCounter(Model, prefix, date) {
  const { id, head } = periodOf(prefix, date);
  const [row] = await Model.aggregate([
    { $match: { serialNo: { $regex: `^${head}` } } },
    { $group: { _id: null, max: { $max: { $toInt: { $arrayElemAt: [{ $split: ['$serialNo', '/'] }, 3] } } } } },
  ]);
  if (row?.max) await Counter.updateOne({ _id: id }, { $max: { seq: row.max } }, { upsert: true });
}

export async function createWithSerial(Model, prefix, data) {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const now = new Date();
    const serialNo = await nextSerial(prefix, now);
    try {
      return await Model.create({ ...data, serialNo });
    } catch (err) {
      const duplicateSerial = err.code === 11000 && err.keyPattern?.serialNo;
      if (!duplicateSerial || attempt === MAX_ATTEMPTS) throw err;
      await syncCounter(Model, prefix, now);
    }
  }
  return null;
}

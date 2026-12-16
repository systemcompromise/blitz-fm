// npm run seed            : user "fm" + data contoh master unit + daftar harga sparepart
// npm run seed:sparepart  : hanya daftar harga sparepart
// npm run seed:demo       : ditambah dokumen contoh untuk ketiga form
// npm run seed:clear      : hapus semua data contoh (user dan daftar harga tidak dihapus)
import { readFile } from 'node:fs/promises';
import bcrypt from 'bcryptjs';
import { FORMS, FORM_KEYS } from '@fm/shared';
import { connectDb, disconnectDb } from '../db.js';
import { FORM_MODELS } from '../models/forms.js';
import { Photo } from '../models/Photo.js';
import { Sparepart } from '../models/Sparepart.js';
import { Unit } from '../models/Unit.js';
import { User } from '../models/User.js';
import { createWithSerial } from '../services/serial.js';
import { SAMPLE_MARK, SAMPLE_USER, sampleDocuments, sampleUnits } from './sampleData.js';

async function seedUser() {
  if (await User.exists({ username: 'fm' })) {
    console.log('User "fm" sudah ada, password tidak diubah.');
    return;
  }
  await User.create({ username: 'fm', passwordHash: await bcrypt.hash('fm', 12), name: 'Fleet Management' });
  console.log('User "fm" dibuat (password: fm). Ganti sebelum dipakai di server publik.');
}

async function seedUnits() {
  const units = sampleUnits();
  const result = await Unit.bulkWrite(
    units.map((unit) => ({
      // $setOnInsert: unit yang sudah ada tidak pernah ditimpa data contoh.
      updateOne: { filter: { plat_key: unit.plat_key }, update: { $setOnInsert: unit }, upsert: true },
    })),
  );
  console.log(`Unit contoh ditambahkan: ${result.upsertedCount}.`);
  return units;
}

/** Daftar harga awal dari file Sparepart_Cost.xlsx. Harga yang sudah diubah di aplikasi tidak ditimpa. */
async function seedSpareparts() {
  const parts = JSON.parse(await readFile(new URL('./spareparts.json', import.meta.url), 'utf8'));
  const result = await Sparepart.bulkWrite(
    parts.map((part) => ({ updateOne: { filter: { kode: part.kode }, update: { $setOnInsert: part }, upsert: true } })),
  );
  console.log(`Sparepart ditambahkan ke daftar harga: ${result.upsertedCount}.`);
}

async function seedDocuments(units) {
  const documents = sampleDocuments(units);
  for (const key of FORM_KEYS) {
    const Model = FORM_MODELS[key];
    if (await Model.exists({ createdBy: SAMPLE_USER })) {
      console.log(`Dokumen contoh ${FORMS[key].menu} sudah ada, dilewati.`);
      continue;
    }
    for (const data of documents[key]) {
      await createWithSerial(Model, FORMS[key].prefix, { ...data, createdBy: SAMPLE_USER });
    }
    console.log(`Dokumen contoh ${FORMS[key].menu}: ${documents[key].length}.`);
  }
}

async function clearSamples() {
  const units = await Unit.deleteMany({ additional_remarks: SAMPLE_MARK });
  console.log(`Unit contoh dihapus: ${units.deletedCount}.`);
  for (const key of FORM_KEYS) {
    const ids = await FORM_MODELS[key].distinct('_id', { createdBy: SAMPLE_USER });
    await Photo.deleteMany({ docId: { $in: ids } });
    const result = await FORM_MODELS[key].deleteMany({ createdBy: SAMPLE_USER });
    console.log(`Dokumen contoh ${FORMS[key].menu} dihapus: ${result.deletedCount}.`);
  }
}

const args = process.argv.slice(2);
await connectDb();
try {
  if (args.includes('--clear')) {
    await clearSamples();
  } else if (args.includes('--sparepart')) {
    await seedSpareparts();
  } else {
    await seedUser();
    const units = await seedUnits();
    await seedSpareparts();
    if (args.includes('--demo')) await seedDocuments(units);
  }
} finally {
  await disconnectDb();
}

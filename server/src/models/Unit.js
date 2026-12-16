import mongoose from 'mongoose';
import { IMPORT_COLUMNS } from '@fm/shared';

const fields = {};
for (const { field, type } of IMPORT_COLUMNS) {
  // Semua kolom opsional. NIK, SIM, telepon, IMEI, VIN, dll. disimpan sebagai string.
  fields[field] = type === 'date' ? { type: Date, default: null } : { type: String, default: '' };
}

fields.plat_no = { type: String, required: true, unique: true };
fields.plat_key = { type: String, required: true, unique: true };
fields.latitude = { type: Number, default: null };
fields.longitude = { type: Number, default: null };

const unitSchema = new mongoose.Schema(fields, { timestamps: true, minimize: false });

unitSchema.index({ area: 1 });
unitSchema.index({ status: 1 });
unitSchema.index({ unit_brand: 1 });
unitSchema.index({ ho_date: 1 });

export const Unit = mongoose.model('Unit', unitSchema);

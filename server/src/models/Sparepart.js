// Daftar harga sparepart dan catatan biaya sparepart per unit.
import mongoose from 'mongoose';
import { formatPlate, plateKey } from '@fm/shared';

const text = { type: String, default: '' };
const money = { type: Number, default: 0, min: 0 };

const sparepartSchema = new mongoose.Schema(
  {
    kode: { type: String, required: true, unique: true },
    kategori: text,
    nama: { type: String, required: true },
    harga: money,
  },
  { timestamps: true, collection: 'sparepart' },
);

const itemSchema = new mongoose.Schema(
  { kode: text, kategori: text, nama: text, qty: { type: Number, default: 1, min: 0 }, harga: money, subtotal: money },
  { _id: false },
);

const costSchema = new mongoose.Schema(
  {
    serialNo: { type: String, required: true, unique: true, immutable: true },
    tanggal: { type: Date, default: null },
    effectiveDate: Date,
    plat_no: text,
    plat_key: text,
    // Salinan dari master unit saat disimpan, untuk filter dashboard.
    area: text,
    status: text,
    unit_brand: text,
    unit_type: text,
    items: { type: [itemSchema], default: [] },
    total: money,
    mekanik: text,
    keterangan: text,
    createdBy: text,
  },
  { timestamps: true, collection: 'sparepart_biaya' },
);

costSchema.pre('validate', function compute() {
  this.plat_key = plateKey(this.plat_no);
  this.plat_no = formatPlate(this.plat_no);
  for (const item of this.items) item.subtotal = Math.round((item.qty || 0) * (item.harga || 0));
  this.total = this.items.reduce((sum, item) => sum + item.subtotal, 0);
  this.effectiveDate = this.tanggal || this.createdAt || new Date();
});

costSchema.index({ plat_key: 1, effectiveDate: -1 });
costSchema.index({ effectiveDate: -1 });

export const Sparepart = mongoose.model('Sparepart', sparepartSchema);
export const SparepartCost = mongoose.model('SparepartCost', costSchema);

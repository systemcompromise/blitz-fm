import mongoose from 'mongoose';

// Satu dokumen per prefix per bulan, contoh _id: "FM1:2026:12".
const counterSchema = new mongoose.Schema(
  {
    _id: { type: String },
    seq: { type: Number, default: 0 },
  },
  { versionKey: false },
);

export const Counter = mongoose.model('Counter', counterSchema);

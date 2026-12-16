import mongoose from 'mongoose';
import { FORM_KEYS } from '@fm/shared';

// Foto disimpan di database (sudah dikecilkan di browser, maks. 3 MB per foto).
const photoSchema = new mongoose.Schema(
  {
    formKey: { type: String, required: true, enum: FORM_KEYS },
    docId: { type: mongoose.Schema.Types.ObjectId, required: true },
    slot: { type: String, required: true },
    contentType: { type: String, required: true, enum: ['image/jpeg', 'image/png'] },
    width: { type: Number, required: true },
    height: { type: Number, required: true },
    size: { type: Number, required: true },
    data: { type: Buffer, required: true },
  },
  { timestamps: true, collection: 'form_foto' },
);

// Satu foto per tempat per dokumen.
photoSchema.index({ docId: 1, slot: 1 }, { unique: true });

export const Photo = mongoose.model('Photo', photoSchema);

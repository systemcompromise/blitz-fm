// Daftar harga sparepart dan biaya sparepart per unit (wajib login).
import { Router } from 'express';
import mongoose from 'mongoose';
import multer from 'multer';
import { formatTanggal, plateKey, toDateInput } from '@fm/shared';
import { HttpError } from '../middleware/errors.js';
import { Sparepart, SparepartCost } from '../models/Sparepart.js';
import { Unit } from '../models/Unit.js';
import { pageResult, paging } from '../services/query.js';
import { createWithSerial } from '../services/serial.js';
import {
  NEWEST_FIRST,
  commitPriceList,
  costStats,
  normalizeKode,
  parsePriceList,
  planPriceList,
  priceListWorkbook,
  transactions,
} from '../services/sparepart.js';
import { excelTable } from '../services/tableExport.js';
import { sendWorkbook } from '../utils/download.js';
import { dateOnly, parseRupiah, str } from '../utils/parse.js';

const EXPORT_LIMIT = 20000;
const MAX_ITEMS = 50;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, done) => {
    if (/\.(xlsx|xls|csv)$/i.test(file.originalname)) done(null, true);
    else done(new HttpError(400, 'Hanya file .xlsx, .xls, atau .csv yang didukung.'));
  },
});

export const sparepartRouter = Router();

const listParts = () => Sparepart.find().sort({ kategori: 1, nama: 1 }).lean();

/* ------------------------------------------------------------ daftar harga */

sparepartRouter.get('/', async (req, res) => {
  const data = await listParts();
  res.json({ data, categories: [...new Set(data.map((s) => s.kategori).filter(Boolean))].sort() });
});

function partInput(body) {
  const kode = normalizeKode(str(body?.kode));
  const nama = str(body?.nama);
  if (!kode || !nama) throw new HttpError(400, 'Kode dan nama sparepart wajib diisi.');
  return { kode, nama, kategori: str(body?.kategori), harga: Math.max(Math.round(parseRupiah(body?.harga) ?? 0), 0) };
}

async function ensureFreeKode(kode, id) {
  const other = await Sparepart.findOne({ kode }).select('_id').lean();
  if (other && String(other._id) !== String(id)) throw new HttpError(409, `Kode ${kode} sudah dipakai.`);
}

const findById = async (Model, id, label) => {
  const doc = mongoose.isValidObjectId(id) ? await Model.findById(id) : null;
  if (!doc) throw new HttpError(404, `${label} tidak ditemukan.`);
  return doc;
};

sparepartRouter.post('/', async (req, res) => {
  const data = partInput(req.body);
  await ensureFreeKode(data.kode);
  res.status(201).json(await Sparepart.create(data));
});

sparepartRouter.get('/export.xlsx', async (req, res) => {
  await sendWorkbook(res, `Daftar_Harga_Sparepart_${toDateInput(new Date())}.xlsx`, await priceListWorkbook(await listParts()));
});

async function readUpload(req) {
  if (!req.file) throw new HttpError(400, 'Pilih file Excel atau CSV terlebih dahulu.');
  return planPriceList(parsePriceList(req.file.buffer, req.file.originalname));
}

sparepartRouter.post('/import/preview', upload.single('file'), async (req, res) => {
  const { fileName, rows, skipped, summary } = await readUpload(req);
  res.json({ fileName, summary, rows: rows.slice(0, 500), skipped: skipped.slice(0, 100) });
});

sparepartRouter.post('/import/commit', upload.single('file'), async (req, res) => {
  const { rows, skipped } = await readUpload(req);
  res.json({ ...(await commitPriceList(rows)), skipped: skipped.length });
});

/* ------------------------------------------------------- biaya per unit */

/** Item biaya: nama dan kategori dari daftar harga bila kodenya dikenal; harga boleh diubah. */
async function costInput(body) {
  const rows = (Array.isArray(body?.items) ? body.items.slice(0, MAX_ITEMS) : []).map((row) => ({
    kode: normalizeKode(str(row?.kode)),
    nama: str(row?.nama),
    qty: Number(str(row?.qty)) > 0 ? Number(str(row?.qty)) : 1,
    harga: parseRupiah(row?.harga),
  }));
  const parts = await Sparepart.find({ kode: { $in: rows.map((r) => r.kode).filter(Boolean) } }).lean();
  const byKode = new Map(parts.map((p) => [p.kode, p]));
  const items = rows
    .map((row) => {
      const part = byKode.get(row.kode);
      return {
        kode: row.kode,
        nama: part?.nama ?? row.nama,
        kategori: part?.kategori ?? '',
        qty: row.qty,
        harga: Math.max(Math.round(row.harga ?? part?.harga ?? 0), 0),
      };
    })
    .filter((item) => item.nama);

  const plat_no = str(body?.plat_no);
  const key = plateKey(plat_no);
  if (!key) throw new HttpError(400, 'Pilih atau ketik Nomor Polisi.');
  if (!items.length) throw new HttpError(400, 'Tambahkan minimal satu sparepart.');

  const unit = await Unit.findOne({ plat_key: key }).select('area status unit_brand unit_type').lean();
  return {
    tanggal: dateOnly(body?.tanggal),
    plat_no,
    area: unit?.area ?? '',
    status: unit?.status ?? '',
    unit_brand: unit?.unit_brand ?? '',
    unit_type: unit?.unit_type ?? '',
    items,
    mekanik: str(body?.mekanik),
    keterangan: str(body?.keterangan).slice(0, 500),
  };
}

sparepartRouter.post('/biaya', async (req, res) => {
  const data = { ...(await costInput(req.body)), createdBy: req.user.username };
  res.status(201).json(await createWithSerial(SparepartCost, 'SPR', data));
});

sparepartRouter.get('/biaya/:id', async (req, res) => {
  res.json(await findById(SparepartCost, req.params.id, 'Data biaya'));
});

sparepartRouter.put('/biaya/:id', async (req, res) => {
  const doc = await findById(SparepartCost, req.params.id, 'Data biaya');
  doc.set(await costInput(req.body));
  await doc.save();
  res.json(doc);
});

sparepartRouter.delete('/biaya/:id', async (req, res) => {
  const doc = await findById(SparepartCost, req.params.id, 'Data biaya');
  await doc.deleteOne();
  res.json({ message: `Data ${doc.serialNo} dihapus.` });
});

/* --------------------------------------------- riwayat gabungan & laporan */

sparepartRouter.get('/transaksi', async (req, res) => {
  const page = paging(req.query);
  const [result] = await SparepartCost.aggregate([
    ...transactions(req.query),
    {
      $facet: {
        data: [NEWEST_FIRST, { $skip: page.skip }, { $limit: page.limit }],
        total: [{ $group: { _id: null, count: { $sum: 1 }, biaya: { $sum: '$biaya' } } }],
      },
    },
  ]);
  res.json({ ...pageResult(result.data, result.total[0]?.count ?? 0, page), totalBiaya: result.total[0]?.biaya ?? 0 });
});

const col = (header, value, width = 18) => ({ header, value, width });
const COLUMNS = [
  col('No.', (r, i) => i + 1, 6),
  col('Tanggal', (r) => formatTanggal(r.tanggal), 13),
  col('Nomor Polisi', (r) => r.plat_no, 16),
  col('Area', (r) => r.area, 16),
  col('Kode Sparepart', (r) => r.kode, 16),
  col('Nama Sparepart / Komponen', (r) => r.nama, 32),
  col('Kategori', (r) => r.kategori, 20),
  col('Jumlah', (r) => r.qty, 9),
  col('Biaya (Rp)', (r) => r.biaya, 14),
  col('Mekanik', (r) => r.mekanik, 16),
  col('Keterangan', (r) => r.keterangan, 24),
  col('Sumber Data', (r) => r.sumber, 18),
  col('No. Referensi', (r) => r.ref, 20),
];

sparepartRouter.get('/transaksi/export.xlsx', async (req, res) => {
  const rows = await SparepartCost.aggregate([...transactions(req.query), NEWEST_FIRST, { $limit: EXPORT_LIMIT }]);
  const total = rows.reduce((sum, r) => sum + (r.biaya || 0), 0);
  const workbook = excelTable({ title: 'Biaya Sparepart', columns: COLUMNS, rows, info: [['Total biaya (Rp)', total]] });
  await sendWorkbook(res, `Biaya_Sparepart_${toDateInput(new Date())}.xlsx`, workbook);
});

sparepartRouter.get('/stats', async (req, res) => {
  const { dateFrom, dateTo, area, status, q } = req.query;
  res.json(await costStats({ dateFrom, dateTo, area, status, q }));
});

// Ubah dan hapus item daftar harga (diletakkan terakhir agar tidak menangkap alamat di atas).
sparepartRouter.put('/:id', async (req, res) => {
  const part = await findById(Sparepart, req.params.id, 'Sparepart');
  const data = partInput(req.body);
  await ensureFreeKode(data.kode, part._id);
  part.set(data);
  await part.save();
  res.json(part);
});

sparepartRouter.delete('/:id', async (req, res) => {
  const part = await findById(Sparepart, req.params.id, 'Sparepart');
  await part.deleteOne();
  res.json({ message: `${part.nama} dihapus dari daftar harga.` });
});

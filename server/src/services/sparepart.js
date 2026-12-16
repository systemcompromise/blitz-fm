// Impor daftar harga sparepart dan gabungan riwayat biaya per unit.
import ExcelJS from 'exceljs';
import * as xlsxModule from 'xlsx';
import { SPAREPART_HEADERS, parseRupiah, plateKey } from '@fm/shared';
import { HttpError } from '../middleware/errors.js';
import { Form3 } from '../models/forms.js';
import { Sparepart, SparepartCost } from '../models/Sparepart.js';
import { escapeRegex, str } from '../utils/parse.js';
import { cellText, loadWorkbook } from './importUnits.js';
import { dateRange } from './query.js';

const XLSX = xlsxModule.default ?? xlsxModule;
const MAX_ROWS = 5000;

export const normalizeKode = (value) => String(value ?? '').trim().toUpperCase().replace(/\s+/g, '');

const normalizeHeader = (value) => String(value ?? '').toUpperCase().replace(/[^A-Z]/g, '');
const HEADER_ALIASES = {
  kode: ['KODESPAREPART', 'KODE'],
  kategori: ['KATEGORI'],
  nama: ['NAMASPAREPART', 'NAMA'],
  harga: ['HARGASATUANRP', 'HARGASATUAN', 'HARGA'],
};
const fieldOf = (header) => Object.entries(HEADER_ALIASES).find(([, names]) => names.includes(normalizeHeader(header)))?.[0];

/** Harga dari sel angka atau teks "Rp 15.500" / "15,500". */
function readPrice(cell) {
  if (cell?.t === 'n') return cell.v >= 0 ? Math.round(cell.v) : null;
  const text = cellText(cell);
  const price = parseRupiah(/^\D*\d{1,3}(,\d{3})+$/.test(text) ? text.replaceAll(',', '') : text);
  return price !== null && price >= 0 ? Math.round(price) : null;
}

/** Baca file daftar harga: kolom KODE SPAREPART, KATEGORI, NAMA SPAREPART, HARGA SATUAN (Rp). */
export function parsePriceList(buffer, filename) {
  const workbook = loadWorkbook(buffer, filename);
  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet?.['!ref']) continue;
    const range = XLSX.utils.decode_range(sheet['!ref']);
    const at = (r, c) => sheet[XLSX.utils.encode_cell({ r, c })];

    for (let header = range.s.r; header <= Math.min(range.s.r + 20, range.e.r); header += 1) {
      const columns = {};
      for (let c = range.s.c; c <= range.e.c; c += 1) {
        const field = fieldOf(cellText(at(header, c)));
        if (field && !(field in columns)) columns[field] = c;
      }
      if (!('kode' in columns && 'nama' in columns)) continue;
      if (range.e.r - header > MAX_ROWS) throw new HttpError(400, `Maksimal ${MAX_ROWS} baris per file.`);

      const rows = new Map();
      const skipped = [];
      for (let r = header + 1; r <= range.e.r; r += 1) {
        const value = (field) => (field in columns ? cellText(at(r, columns[field])) : '');
        const kode = normalizeKode(value('kode'));
        const nama = value('nama');
        const kategori = value('kategori');
        if (!kode && !nama && !kategori && !value('harga')) continue;
        const line = r + 1;
        if (!kode || !nama) {
          skipped.push({ line, reason: `${!kode ? 'KODE SPAREPART' : 'NAMA SPAREPART'} kosong` });
          continue;
        }
        const harga = 'harga' in columns ? readPrice(at(r, columns.harga)) : null;
        if (rows.has(kode)) skipped.push({ line: rows.get(kode).line, reason: `KODE ${kode} ganda, dipakai baris ${line}` });
        rows.set(kode, { line, kode, nama, kategori, harga });
      }
      return { fileName: filename, rows: [...rows.values()], skipped };
    }
  }
  throw new HttpError(400, 'Header "KODE SPAREPART" dan "NAMA SPAREPART" tidak ditemukan.');
}

/** Tandai tiap baris: baru / diperbarui / sama. */
export async function planPriceList(parsed) {
  const found = await Sparepart.find({ kode: { $in: parsed.rows.map((r) => r.kode) } }).lean();
  const existing = new Map(found.map((s) => [s.kode, s]));
  for (const row of parsed.rows) {
    const old = existing.get(row.kode);
    if (!old) row.action = 'baru';
    else {
      const same = old.nama === row.nama && (!row.kategori || old.kategori === row.kategori) && (row.harga === null || old.harga === row.harga);
      row.action = same ? 'sama' : 'perbarui';
      row.hargaLama = old.harga;
    }
  }
  const count = (action) => parsed.rows.filter((r) => r.action === action).length;
  return { ...parsed, summary: { baru: count('baru'), diperbarui: count('perbarui'), sama: count('sama'), dilewati: parsed.skipped.length } };
}

/** Upsert per KODE. Kategori atau harga yang kosong di file tidak menghapus nilai lama. */
export async function commitPriceList(rows) {
  if (!rows.length) return { inserted: 0, updated: 0 };
  const result = await Sparepart.bulkWrite(
    rows.map(({ kode, nama, kategori, harga }) => ({
      updateOne: {
        filter: { kode },
        update: { $set: { kode, nama, ...(kategori && { kategori }), ...(harga !== null && { harga }) } },
        upsert: true,
      },
    })),
  );
  return { inserted: result.upsertedCount, updated: result.modifiedCount };
}

/** File Excel berisi daftar harga saat ini; bisa diubah lalu diunggah lagi. */
export async function priceListWorkbook(items) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Sparepart', { views: [{ state: 'frozen', ySplit: 1 }] });
  sheet.columns = SPAREPART_HEADERS.map((header, i) => ({ header, width: [20, 24, 36, 22][i] }));
  sheet.getColumn(4).numFmt = '#,##0';
  for (const s of items) sheet.addRow([s.kode, s.kategori, s.nama, s.harga]);
  sheet.getRow(1).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E78' } };
  });
  return workbook;
}

/* ------------------------------------------------- riwayat biaya per unit */

const exact = (value) => new RegExp(`^\\s*${escapeRegex(value)}\\s*$`, 'i');

/**
 * Satu daftar transaksi dari dua sumber: input biaya sparepart dan baris perbaikan Form Pemeriksaan.
 * Dihitung langsung dari keduanya, jadi selalu sama dengan data aslinya.
 */
export function transactions({ platKey, dateFrom, dateTo, area, status, q } = {}) {
  const and = [];
  const range = dateRange(dateFrom, dateTo);
  if (range) and.push({ tanggal: range });
  if (str(area)) and.push({ area: exact(str(area)) });
  if (str(status)) and.push({ status: exact(str(status)) });
  const search = str(q).slice(0, 80);
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    const or = ['plat_no', 'nama', 'kode', 'ref', 'mekanik'].map((field) => ({ [field]: rx }));
    if (plateKey(search)) or.push({ plat_key: new RegExp(plateKey(search)) }); // "B1002" = "B 1002"
    and.push({ $or: or });
  }

  const repairs = [
    ...(platKey ? [{ $match: { 'units.plat_key': platKey } }] : []),
    { $unwind: '$perbaikan' },
    {
      $project: {
        _id: 0,
        sumber: { $literal: 'Form Pemeriksaan' },
        docId: '$_id',
        ref: '$serialNo',
        tanggal: { $ifNull: ['$perbaikan.tanggal', '$effectiveDate'] },
        plat_no: { $ifNull: [{ $first: '$units.plat_no' }, ''] },
        plat_key: { $ifNull: [{ $first: '$units.plat_key' }, ''] },
        area: { $first: '$units.area' },
        status: { $first: '$units.status' },
        kode: '$perbaikan.kode',
        nama: '$perbaikan.komponen',
        kategori: '$perbaikan.kategori',
        qty: { $ifNull: ['$perbaikan.qty', 1] },
        biaya: { $ifNull: ['$perbaikan.biaya', 0] },
        mekanik: '$perbaikan.mekanik',
        keterangan: '$perbaikan.tindakan',
      },
    },
  ];

  return [
    ...(platKey ? [{ $match: { plat_key: platKey } }] : []),
    { $unwind: '$items' },
    {
      $project: {
        _id: 0,
        sumber: { $literal: 'Input biaya' },
        docId: '$_id',
        ref: '$serialNo',
        tanggal: '$effectiveDate',
        plat_no: 1,
        plat_key: 1,
        area: 1,
        status: 1,
        kode: '$items.kode',
        nama: '$items.nama',
        kategori: '$items.kategori',
        qty: '$items.qty',
        biaya: '$items.subtotal',
        mekanik: 1,
        keterangan: 1,
      },
    },
    { $unionWith: { coll: Form3.collection.name, pipeline: repairs } },
    ...(and.length ? [{ $match: { $and: and } }] : []),
  ];
}

export const NEWEST_FIRST = { $sort: { tanggal: -1, ref: -1 } };

const group = (id, extra = {}) => [
  { $group: { _id: id, total: { $sum: '$biaya' }, count: { $sum: 1 }, ...extra } },
  { $sort: { total: -1, _id: 1 } },
];

export async function costStats(filters) {
  const [result] = await SparepartCost.aggregate([
    ...transactions(filters),
    {
      $facet: {
        total: [{ $group: { _id: null, total: { $sum: '$biaya' }, count: { $sum: 1 } } }],
        units: [{ $match: { plat_key: { $nin: ['', null] } } }, { $group: { _id: '$plat_key' } }, { $count: 'count' }],
        byCategory: group({ $ifNull: ['$kategori', ''] }),
        byPart: [...group('$nama', { qty: { $sum: '$qty' } }), { $limit: 8 }],
        byUnit: [...group('$plat_no'), { $limit: 8 }],
      },
    },
  ]);
  const series = (rows, fallback) => rows.map((r) => ({ label: r._id || fallback, value: r.total, count: r.count }));
  return {
    total: result.total[0]?.total ?? 0,
    count: result.total[0]?.count ?? 0,
    units: result.units[0]?.count ?? 0,
    byCategory: series(result.byCategory, 'Lainnya'),
    byPart: series(result.byPart, 'Tanpa nama'),
    byUnit: series(result.byUnit, 'Tanpa plat'),
  };
}

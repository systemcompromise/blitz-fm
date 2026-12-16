// Impor master unit dari Excel/CSV: baca -> pratinjau -> simpan (upsert per PLAT NO).
import * as xlsxModule from 'xlsx';
import { IMPORT_COLUMNS, formatPlate, formatTanggal, plateKey } from '@fm/shared';
import { HttpError } from '../middleware/errors.js';
import { Unit } from '../models/Unit.js';
import { fromExcelSerial, parseDateText, parseLatLng, stripControl } from '../utils/parse.js';

// Build CommonJS (npm) menaruh API di `default`; build ESM (CDN SheetJS) memakai named export.
const XLSX = xlsxModule.default ?? xlsxModule;

const MAX_ROWS = 50000;
const BATCH_SIZE = 1000;
const MAX_PLATE_LENGTH = 12;
const SCIENTIFIC = /^\d+(?:[.,]\d+)?E\+\d+$/i;

const normalizeHeader = (value) => String(value ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');

const HEADERS = new Map(IMPORT_COLUMNS.map((c) => [normalizeHeader(c.header), c]));
const PLATE_COLUMN = IMPORT_COLUMNS[0];
for (const alias of ['NOPOL', 'NOMORPOLISI', 'PLATNOMOR']) HEADERS.set(alias, PLATE_COLUMN);
HEADERS.set('REMARKS', IMPORT_COLUMNS.find((c) => c.field === 'remaks'));

/* ---------------------------------------------------------------- membaca */

export function loadWorkbook(buffer, filename) {
  try {
    if (/\.csv$/i.test(filename)) {
      let text = buffer.toString('utf8');
      if (text.includes('�')) text = buffer.toString('latin1');
      // raw: true -> semua nilai tetap teks (IMEI/NIK tidak dikonversi menjadi angka).
      return XLSX.read(text.replace(/^﻿/, ''), { type: 'string', raw: true });
    }
    return XLSX.read(buffer, { type: 'buffer', cellNF: true, cellDates: false });
  } catch {
    throw new HttpError(400, 'File tidak bisa dibaca. Pastikan formatnya .xlsx, .xls, atau .csv.');
  }
}

/** Cari baris header (memuat PLAT NO) pada 20 baris pertama tiap sheet. */
function findTable(workbook) {
  for (const name of workbook.SheetNames) {
    const sheet = workbook.Sheets[name];
    if (!sheet?.['!ref']) continue;
    const range = XLSX.utils.decode_range(sheet['!ref']);
    for (let r = range.s.r; r <= Math.min(range.s.r + 20, range.e.r); r += 1) {
      const headers = [];
      for (let c = range.s.c; c <= Math.min(range.e.c, range.s.c + 250); c += 1) {
        const cell = sheet[XLSX.utils.encode_cell({ r, c })];
        if (cell && String(cell.v ?? '').trim()) headers.push({ c, name: String(cell.v).trim() });
      }
      if (headers.some((h) => HEADERS.get(normalizeHeader(h.name)) === PLATE_COLUMN)) {
        return { name, sheet, headerRow: r, headers };
      }
    }
  }
  throw new HttpError(400, 'Header "PLAT NO" tidak ditemukan. Gunakan template dari tombol "Unduh Template Excel".');
}

function lastRowOf(sheet, headerRow) {
  let last = headerRow;
  for (const address of Object.keys(sheet)) {
    if (address[0] === '!') continue;
    const row = Number(address.replace(/^[A-Z]+/, '')) - 1;
    if (row > last) last = row;
  }
  return last;
}

/** Format angka Excel yang memuat token tanggal/waktu di luar teks literal. */
const isDateCell = (cell) =>
  cell.t === 'n' &&
  Boolean(cell.z) &&
  /[ymdhs]/i.test(String(cell.z).replace(/general/i, '').replace(/"[^"]*"|\\.|\[[^\]]*\]|[_*]./g, ''));

function numberText(n) {
  if (Number.isInteger(n)) return Math.abs(n) < 1e21 ? String(n) : BigInt(n).toString();
  return String(Number(n.toPrecision(15)));
}

export function cellText(cell) {
  if (!cell || cell.t === 'e' || cell.t === 'z' || cell.v === undefined || cell.v === null) return '';
  if (cell.t === 'n') return isDateCell(cell) ? formatTanggal(fromExcelSerial(cell.v)) : numberText(cell.v);
  if (cell.t === 'b') return cell.v ? 'TRUE' : 'FALSE';
  return stripControl(cell.v).replace(/ /g, ' ').trim();
}

/** Alasan nilai angka panjang dianggap rusak, atau null. */
function damagedReason(type, cell, text) {
  if (SCIENTIFIC.test(text.replace(/\s/g, ''))) return 'sudah berformat ilmiah di file sumber';
  if (cell.t !== 'n') return null;
  const digits = text.replace(/\D/g, '');
  if (digits.length > 15) return 'tersimpan sebagai angka lebih dari 15 digit, digit belakang kemungkinan sudah berubah';
  if (type === 'id' && digits.length >= 10 && digits.replace(/0+$/, '').length <= 6) {
    return 'kemungkinan sudah dibulatkan dari format ilmiah';
  }
  return null;
}

/** Mengembalikan nilai field; `undefined` berarti "jangan sentuh field ini". */
function readValue(column, cell, warn) {
  const text = cellText(cell);
  if (text === '') return column.type === 'date' ? null : '';

  if (column.type === 'date') {
    if (cell.t === 'n') {
      // Nomor seri tanggal Excel yang masuk akal (1954-2119).
      if (cell.v > 20000 && cell.v < 80000) return fromExcelSerial(cell.v);
      warn(`${column.header} "${cell.v}" bukan tanggal, diabaikan`);
      return undefined;
    }
    const { date, swapped } = parseDateText(text);
    if (!date) {
      warn(`${column.header} "${text}" tidak dikenali sebagai tanggal, diabaikan`);
      return undefined;
    }
    if (swapped) warn(`${column.header} "${text}" dibaca sebagai bulan/hari/tahun`);
    return date;
  }

  if (column.type === 'latlng' && !parseLatLng(text)) {
    warn(`${column.header} "${text}" bukan koordinat "lat, lng" yang valid`);
  }
  return text.replace(/^'/, '');
}

export function parseImport(buffer, filename) {
  const table = findTable(loadWorkbook(buffer, filename));
  const { sheet, headerRow, headers } = table;

  const mapped = [];
  const unknown = [];
  const used = new Set();
  for (const header of headers) {
    const column = HEADERS.get(normalizeHeader(header.name));
    if (column && !used.has(column.field)) {
      used.add(column.field);
      mapped.push({ ...column, c: header.c });
    } else {
      unknown.push(header.name);
    }
  }

  const lastRow = lastRowOf(sheet, headerRow);
  if (lastRow - headerRow > MAX_ROWS) throw new HttpError(400, `Maksimal ${MAX_ROWS} baris per file.`);

  const byKey = new Map();
  const skipped = [];
  const warnings = [];
  let total = 0;
  let valid = 0;

  for (let r = headerRow + 1; r <= lastRow; r += 1) {
    const cells = mapped.map((column) => [column, sheet[XLSX.utils.encode_cell({ r, c: column.c })]]);
    if (cells.every(([, cell]) => cellText(cell) === '')) continue;
    total += 1;
    const line = r + 1;

    const plateText = cellText(cells.find(([column]) => column.field === 'plat_no')?.[1]);
    const key = plateKey(plateText);
    if (!key) {
      skipped.push({ line, reason: 'PLAT NO kosong' });
      continue;
    }
    if (!/\d/.test(key) || key.length > MAX_PLATE_LENGTH) {
      skipped.push({ line, reason: `PLAT NO tidak valid: "${plateText}"` });
      continue;
    }
    valid += 1;

    const plat = formatPlate(plateText);
    const warn = (message) => warnings.push({ line, plat_no: plat, message });
    const values = {};
    const damaged = new Set();

    for (const [column, cell] of cells) {
      if (column.field === 'plat_no') continue;
      const value = readValue(column, cell, warn);
      if (value === undefined) continue;
      values[column.field] = value;

      if ((column.type === 'id' || column.type === 'code') && value !== '') {
        const reason = damagedReason(column.type, cell, value);
        if (reason) {
          damaged.add(column.field);
          warn(`${column.header} "${value}" ${reason}`);
        } else if (column.field === 'no_telepon' && cell.t === 'n' && value.startsWith('8')) {
          warn(`NO TELEPON "${value}" tersimpan sebagai angka, angka 0 di depan kemungkinan hilang`);
        }
      }
    }

    const existing = byKey.get(key);
    if (existing) {
      warn(`PLAT NO ganda di file (juga di baris ${existing.line}), isinya digabung`);
      for (const [field, value] of Object.entries(values)) {
        if (value === '' || value === null) continue;
        existing.values[field] = value;
        if (damaged.has(field)) existing.damaged.add(field);
        else existing.damaged.delete(field);
      }
    } else {
      byKey.set(key, { line, plat_no: plat, plat_key: key, values, damaged });
    }
  }

  return {
    fileName: filename,
    sheetName: table.name,
    columns: {
      recognized: mapped.map((c) => c.header),
      missing: IMPORT_COLUMNS.filter((c) => !used.has(c.field)).map((c) => c.header),
      unknown,
    },
    total,
    valid,
    rows: [...byKey.values()],
    skipped,
    warnings,
  };
}

/* ------------------------------------------------- rencana & penyimpanan */

/** Bandingkan dengan database: tandai baris baru/diperbarui, lindungi nilai lama yang masih baik. */
export async function planImport(parsed) {
  const keys = parsed.rows.map((r) => r.plat_key);
  const existing = new Map();
  for (let i = 0; i < keys.length; i += BATCH_SIZE) {
    const found = await Unit.find(
      { plat_key: { $in: keys.slice(i, i + BATCH_SIZE) } },
      { plat_key: 1, nik: 1, sim: 1, no_telepon: 1, imei: 1, vin: 1, no_motor: 1, battery_id_1: 1, battery_id_2: 1 },
    ).lean();
    for (const unit of found) existing.set(unit.plat_key, unit);
  }

  for (const row of parsed.rows) {
    const old = existing.get(row.plat_key);
    row.action = old ? 'perbarui' : 'baru';
    if (!old) continue;
    for (const field of row.damaged) {
      if (old[field] && old[field] !== row.values[field] && !SCIENTIFIC.test(old[field])) {
        delete row.values[field];
        parsed.warnings.push({
          line: row.line,
          plat_no: row.plat_no,
          message: `Nilai lama ${field.toUpperCase().replace(/_/g, ' ')} ("${old[field]}") dipertahankan`,
        });
      }
    }
  }
  return parsed;
}

export function summarize(parsed) {
  const baru = parsed.rows.filter((r) => r.action === 'baru').length;
  return {
    total: parsed.total,
    valid: parsed.valid,
    baru,
    diperbarui: parsed.rows.length - baru,
    dilewati: parsed.skipped.length,
    ganda: parsed.valid - parsed.rows.length,
    peringatan: parsed.warnings.length,
  };
}

export async function commitImport(parsed, { overwriteEmpty = false } = {}) {
  const operations = parsed.rows.map((row) => {
    const set = { plat_no: row.plat_no, plat_key: row.plat_key };
    for (const [field, value] of Object.entries(row.values)) {
      const empty = value === '' || value === null;
      if (!empty || overwriteEmpty) set[field] = value;
    }
    if ('last_location' in set) {
      const point = parseLatLng(set.last_location);
      set.latitude = point?.latitude ?? null;
      set.longitude = point?.longitude ?? null;
    }
    return { updateOne: { filter: { plat_key: row.plat_key }, update: { $set: set }, upsert: true } };
  });

  let inserted = 0;
  let updated = 0;
  for (let i = 0; i < operations.length; i += BATCH_SIZE) {
    const result = await Unit.bulkWrite(operations.slice(i, i + BATCH_SIZE), { ordered: false });
    inserted += result.upsertedCount;
    updated += result.matchedCount;
  }
  return { inserted, updated, skipped: parsed.skipped.length, warnings: parsed.warnings.length };
}

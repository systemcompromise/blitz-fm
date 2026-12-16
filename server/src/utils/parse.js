// Fungsi murni untuk membaca input dari request dan file impor.
import { parseRupiah as sharedParseRupiah } from '@fm/shared';

export const one = (value) => (Array.isArray(value) ? value[0] : value);

// Karakter kontrol tidak sah di dalam XML (bisa merusak file Word/Excel).
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g;

export const stripControl = (value) => String(value).replace(CONTROL_CHARS, '');

export const str = (value) => {
  const v = one(value);
  return v === undefined || v === null || typeof v === 'object' ? '' : stripControl(v).trim();
};

export const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const pad = (n) => String(n).padStart(2, '0');

const MONTHS = {
  jan: 1, januari: 1, january: 1,
  feb: 2, februari: 2, february: 2, peb: 2, pebruari: 2,
  mar: 3, maret: 3, march: 3,
  apr: 4, april: 4,
  mei: 5, may: 5,
  jun: 6, juni: 6, june: 6,
  jul: 7, juli: 7, july: 7,
  agu: 8, ags: 8, agt: 8, agustus: 8, aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  okt: 10, oktober: 10, oct: 10, october: 10,
  nov: 11, november: 11, nop: 11, nopember: 11,
  des: 12, desember: 12, dec: 12, december: 12,
};

/** Tanggal murni disimpan sebagai tengah malam UTC; null bila tidak valid. */
export function makeDate(year, month, day) {
  const date = new Date(Date.UTC(year, month - 1, day));
  const valid =
    year >= 1900 && year <= 2200 &&
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return valid ? date : null;
}

const fullYear = (text) => {
  const n = Number(text);
  if (text.length > 2) return n;
  return n < 80 ? 2000 + n : 1900 + n;
};

/** Nomor seri tanggal Excel (hari sejak 1899-12-30). */
export function fromExcelSerial(serial) {
  const date = new Date(Math.floor(serial) * 86400000 + Date.UTC(1899, 11, 30));
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Membaca tanggal campuran: 07/03/24, 12/9/2026, 28-May-2026, 2026-05-28, 28 Mei 2026.
 * Urutan angka dibaca hari/bulan/tahun (format Indonesia). `swapped` = true bila
 * hanya masuk akal sebagai bulan/hari.
 */
export function parseDateText(input) {
  const s = String(input ?? '').trim();
  if (!s) return { date: null, swapped: false };
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[ T].*)?$/);
  if (m) return { date: makeDate(+m[1], +m[2], +m[3]), swapped: false };

  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})(?:\s+\d{1,2}[:.]\d{2}(?:[:.]\d{2})?)?$/);
  if (m) {
    let day = +m[1];
    let month = +m[2];
    const swapped = month > 12 && day <= 12;
    if (swapped) [day, month] = [month, day];
    return { date: makeDate(fullYear(m[3]), month, day), swapped };
  }

  m = s.match(/^(\d{1,2})[-/\s.]+([A-Za-z]+)[-/\s.,']+(\d{4}|\d{2})$/);
  if (m) {
    const month = MONTHS[m[2].toLowerCase()];
    return { date: month ? makeDate(fullYear(m[3]), month, +m[1]) : null, swapped: false };
  }

  m = s.match(/^([A-Za-z]+)[-\s.]+(\d{1,2}),?[-\s]+(\d{4}|\d{2})$/);
  if (m) {
    const month = MONTHS[m[1].toLowerCase()];
    return { date: month ? makeDate(fullYear(m[3]), month, +m[2]) : null, swapped: false };
  }

  if (/^\d{5}$/.test(s) && +s > 20000 && +s < 80000) return { date: fromExcelSerial(+s), swapped: false };
  return { date: null, swapped: false };
}

/** "-6.2, 106.8" -> { latitude, longitude }, atau null bila tidak valid. */
export function parseLatLng(input) {
  const m = String(input ?? '').match(/^\s*\(?\s*([+-]?\d{1,2}(?:\.\d+)?)\s*[,;]\s*([+-]?\d{1,3}(?:\.\d+)?)\s*\)?\s*$/);
  if (!m) return null;
  const latitude = Number(m[1]);
  const longitude = Number(m[2]);
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  return { latitude, longitude };
}

/** Input <input type="date"> (YYYY-MM-DD). */
export function dateOnly(value) {
  const s = str(value);
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/);
  return m ? makeDate(+m[1], +m[2], +m[3]) : null;
}

/** Input <input type="datetime-local">, dianggap WIB. */
export function dateTimeWib(value) {
  const s = str(value);
  const m = s.match(/^(\d{4}-\d{2}-\d{2})(?:T(\d{2}):(\d{2}))?/);
  if (!m) return null;
  const date = new Date(`${m[1]}T${pad(m[2] ?? 0)}:${pad(m[3] ?? 0)}:00+07:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Sama dengan yang dipakai client untuk menghitung total biaya. */
export const parseRupiah = (value) => sharedParseRupiah(typeof value === 'number' ? value : str(value));

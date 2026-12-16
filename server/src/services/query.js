// Filter, sorting, dan pagination dari query string.
import { FORMS, plateKey } from '@fm/shared';
import { escapeRegex, str } from '../utils/parse.js';

const EXTRA_SEARCH = {
  form1: [],
  form2: ['namaPengirim', 'namaPenerima', 'namaPengemudi', 'perusahaanAngkutan', 'noPolTruk'],
  form3: ['docRef', 'lokasiAsal', 'pemeriksa.nama'],
};

/** Cocok persis tanpa membedakan huruf besar/kecil dan spasi tepi. */
const exact = (value) => new RegExp(`^\\s*${escapeRegex(value)}\\s*$`, 'i');

/** Rentang hari kalender WIB. */
export function dateRange(from, to) {
  const range = {};
  const isDay = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
  if (isDay(str(from))) range.$gte = new Date(`${str(from)}T00:00:00+07:00`);
  if (isDay(str(to))) range.$lt = new Date(Date.parse(`${str(to)}T00:00:00+07:00`) + 86400000);
  return Object.keys(range).length ? range : null;
}

export function documentFilter(query, formKey) {
  const and = [];
  const range = dateRange(query.dateFrom, query.dateTo);
  if (range) and.push({ effectiveDate: range });
  if (str(query.area)) and.push({ 'units.area': exact(str(query.area)) });
  if (str(query.status)) and.push({ 'units.status': exact(str(query.status)) });
  if (str(query.brand)) and.push({ 'units.unit_brand': exact(str(query.brand)) });

  const docStatus = str(query.docStatus);
  if (docStatus && formKey) {
    const field = FORMS[formKey].statusField;
    and.push({ [field]: docStatus === 'kosong' ? { $in: ['', null] } : docStatus });
  }

  const q = str(query.q).slice(0, 80);
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    const fields = ['serialNo', 'units.plat_no', 'units.rider_name', 'units.vin', ...(EXTRA_SEARCH[formKey] ?? [])];
    const or = fields.map((field) => ({ [field]: rx }));
    if (plateKey(q)) or.push({ 'units.plat_key': new RegExp(plateKey(q)) });
    and.push({ $or: or });
  }
  return and.length ? { $and: and } : {};
}

export function unitFilter(query) {
  const and = [];
  const range = dateRange(query.dateFrom, query.dateTo);
  if (range) and.push({ ho_date: range });
  if (str(query.area)) and.push({ area: exact(str(query.area)) });
  if (str(query.status)) and.push({ status: exact(str(query.status)) });
  if (str(query.brand)) and.push({ unit_brand: exact(str(query.brand)) });
  const q = str(query.q).slice(0, 80);
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    const or = ['plat_no', 'rider_name', 'vin', 'no_motor', 'imei'].map((field) => ({ [field]: rx }));
    if (plateKey(q)) or.push({ plat_key: new RegExp(plateKey(q)) });
    and.push({ $or: or });
  }
  return and.length ? { $and: and } : {};
}

export function paging(query) {
  const limit = Math.min(Math.max(parseInt(str(query.limit), 10) || 10, 1), 100);
  const page = Math.max(parseInt(str(query.page), 10) || 1, 1);
  return { page, limit, skip: (page - 1) * limit };
}

export function sorting(query, allowed, fallback = 'createdAt') {
  const field = allowed.includes(str(query.sort)) ? str(query.sort) : fallback;
  const direction = str(query.order) === 'asc' ? 1 : -1;
  return { [field]: direction, _id: direction };
}

export const pageResult = (data, total, { page, limit }) => ({
  data,
  total,
  page,
  limit,
  pages: Math.max(Math.ceil(total / limit), 1),
});

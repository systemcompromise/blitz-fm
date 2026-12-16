// CRUD, statistik, export, dan cetak untuk ketiga form (/api/forms/form1|form2|form3).
import { Router } from 'express';
import mongoose from 'mongoose';
import { FORMS, formatTanggal, labelOf, toDateInput } from '@fm/shared';
import { HttpError } from '../middleware/errors.js';
import { FORM_MODELS } from '../models/forms.js';
import { clean, countBy, countDocsByUnit, toSeries } from '../services/aggregate.js';
import { toDocument } from '../services/input.js';
import {
  deletePhotos,
  findPhoto,
  listPhotos,
  loadPhotos,
  photoUpload,
  replacePhoto,
  toPhoto,
} from '../services/photos.js';
import { Photo } from '../models/Photo.js';
import { renderExcel } from '../services/print/excel.js';
import { renderWord } from '../services/print/word.js';
import { documentFilter, pageResult, paging, sorting } from '../services/query.js';
import { createWithSerial } from '../services/serial.js';
import { excelTable, formColumns } from '../services/tableExport.js';
import { sendFile, sendWorkbook } from '../utils/download.js';
import { str } from '../utils/parse.js';

const EXPORT_LIMIT = 20000;
const SORTABLE = ['serialNo', 'effectiveDate', 'createdAt', 'units.plat_no', 'units.area', 'units.status'];

export const formsRouter = Router();

formsRouter.param('formKey', (req, res, next, formKey) => {
  if (!Object.hasOwn(FORMS, formKey)) return next(new HttpError(404, 'Form tidak ditemukan.'));
  req.form = FORMS[formKey];
  req.Model = FORM_MODELS[formKey];
  return next();
});

async function findDocument(req) {
  const doc = mongoose.isValidObjectId(req.params.id) ? await req.Model.findById(req.params.id) : null;
  if (!doc) throw new HttpError(404, 'Dokumen tidak ditemukan.');
  return doc;
}

const sortOf = (req) => sorting(req.query, [...SORTABLE, req.form.statusField]);

formsRouter.get('/:formKey', async (req, res) => {
  const filter = documentFilter(req.query, req.form.key);
  const page = paging(req.query);
  const [data, total] = await Promise.all([
    req.Model.find(filter).sort(sortOf(req)).skip(page.skip).limit(page.limit).lean(),
    req.Model.countDocuments(filter),
  ]);
  res.json(pageResult(data, total, page));
});

formsRouter.get('/:formKey/stats', async (req, res) => {
  const [year, month] = toDateInput(new Date()).split('-');
  const startOfMonth = new Date(`${year}-${month}-01T00:00:00+07:00`);

  const facets = {
    total: [{ $count: 'count' }],
    thisMonth: [{ $match: { createdAt: { $gte: startOfMonth } } }, { $count: 'count' }],
    byStatus: countBy({ $ifNull: [`$${req.form.statusField}`, ''] }),
    byArea: countDocsByUnit('area'),
    byUnitStatus: countDocsByUnit('status'),
    units: [
      { $unwind: '$units' },
      { $match: { 'units.plat_key': { $nin: ['', null] } } },
      { $group: { _id: clean('$units.plat_key') } },
      { $count: 'count' },
    ],
  };
  if (req.form.key === 'form3') {
    facets.cost = [{ $group: { _id: null, count: { $sum: '$totalBiaya' } } }];
  }
  const [result] = await req.Model.aggregate([{ $facet: facets }]);
  const first = (rows) => rows?.[0]?.count ?? 0;

  res.json({
    total: first(result.total),
    thisMonth: first(result.thisMonth),
    unitsCovered: first(result.units),
    byStatus: result.byStatus.map((r) => ({
      value: r._id || 'kosong',
      label: labelOf(req.form.statusOptions, r._id, 'Belum diisi'),
      count: r.count,
    })),
    byArea: toSeries(result.byArea),
    byUnitStatus: toSeries(result.byUnitStatus),
    ...(facets.cost && { totalBiaya: first(result.cost) }),
  });
});

formsRouter.get('/:formKey/export.xlsx', async (req, res) => {
  const all = str(req.query.all) === '1';
  const filter = all ? {} : documentFilter(req.query, req.form.key);
  const rows = await req.Model.find(filter).sort(sortOf(req)).limit(EXPORT_LIMIT).lean();
  const info = all ? [['Filter', 'Semua data']] : describeFilters(req.query, req.form);
  const workbook = excelTable({ title: req.form.menu, columns: formColumns(req.form.key), rows, info });
  await sendWorkbook(res, `${req.form.filePrefix}_Data_${toDateInput(new Date())}.xlsx`, workbook);
});

formsRouter.post('/:formKey', async (req, res) => {
  const data = { ...toDocument(req.form.key, req.body), createdBy: req.user.username };
  const doc = await createWithSerial(req.Model, req.form.prefix, data);
  res.status(201).json(doc);
});

formsRouter.get('/:formKey/:id', async (req, res) => {
  const doc = await findDocument(req);
  res.json({ ...doc.toJSON(), photos: await listPhotos(doc._id) });
});

formsRouter.put('/:formKey/:id', async (req, res) => {
  const doc = await findDocument(req);
  doc.set(toDocument(req.form.key, req.body));
  await doc.save();
  res.json(doc);
});

formsRouter.delete('/:formKey/:id', async (req, res) => {
  const doc = await findDocument(req);
  await doc.deleteOne();
  await deletePhotos(doc._id);
  res.json({ message: `Dokumen ${doc.serialNo} dihapus.` });
});

const fileName = (form, doc, extension) => `${form.filePrefix}_${doc.serialNo.replaceAll('/', '-')}.${extension}`;

/* -------------------------------------------------------------------- foto */

formsRouter.get('/:formKey/:id/photos/:photoId', async (req, res) => {
  const doc = await findDocument(req);
  const photo = mongoose.isValidObjectId(req.params.photoId) ? await findPhoto(doc._id, req.params.photoId) : null;
  if (!photo) throw new HttpError(404, 'Foto tidak ditemukan.');
  res.set('Cache-Control', 'private, max-age=3600').type(photo.contentType).send(photo.data);
});

// Unggah atau ganti foto pada satu tempat (field "slot" + file "foto").
formsRouter.post('/:formKey/:id/photos', photoUpload.single('foto'), async (req, res) => {
  const doc = await findDocument(req);
  if (!req.file) throw new HttpError(400, 'Pilih foto terlebih dahulu.');
  res.status(201).json(await replacePhoto(doc._id, toPhoto(req.form.key, str(req.body?.slot), req.file)));
});

formsRouter.delete('/:formKey/:id/photos/:photoId', async (req, res) => {
  const doc = await findDocument(req);
  const { deletedCount } = mongoose.isValidObjectId(req.params.photoId)
    ? await Photo.deleteOne({ _id: req.params.photoId, docId: doc._id })
    : { deletedCount: 0 };
  if (!deletedCount) throw new HttpError(404, 'Foto tidak ditemukan.');
  res.json({ message: 'Foto dihapus.' });
});

/* ------------------------------------------------------------------- cetak */

formsRouter.get('/:formKey/:id/print.docx', async (req, res) => {
  const doc = (await findDocument(req)).toObject();
  const file = await renderWord(req.form.key, doc, await loadPhotos(doc._id));
  sendFile(res, fileName(req.form, doc, 'docx'), 'docx', file);
});

formsRouter.get('/:formKey/:id/print.xlsx', async (req, res) => {
  const doc = (await findDocument(req)).toObject();
  const workbook = await renderExcel(req.form.key, doc, await loadPhotos(doc._id));
  await sendWorkbook(res, fileName(req.form, doc, 'xlsx'), workbook);
});

/** Ringkasan filter aktif untuk ditulis di dalam file export. */
export function describeFilters(query, form) {
  const rows = [];
  const from = str(query.dateFrom);
  const to = str(query.dateTo);
  if (from || to) rows.push(['Tanggal', `${formatTanggal(from) || 'awal'} s.d. ${formatTanggal(to) || 'sekarang'}`]);
  if (str(query.area)) rows.push(['Area', str(query.area)]);
  if (str(query.status)) rows.push(['Status unit', str(query.status)]);
  if (str(query.brand)) rows.push(['Brand', str(query.brand)]);
  if (form && str(query.docStatus)) {
    rows.push([form.statusLabel, labelOf(form.statusOptions, str(query.docStatus), str(query.docStatus))]);
  }
  if (str(query.q)) rows.push(['Pencarian', str(query.q)]);
  return rows.length ? rows : [['Filter', 'Semua data']];
}

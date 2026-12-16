import { Router } from 'express';
import mongoose from 'mongoose';
import multer from 'multer';
import { FORMS, FORM_KEYS, UNIT_FIELDS, plateKey } from '@fm/shared';
import { HttpError } from '../middleware/errors.js';
import { FORM_MODELS } from '../models/forms.js';
import { Unit } from '../models/Unit.js';
import { SparepartCost } from '../models/Sparepart.js';
import { unionForms } from '../services/aggregate.js';
import { NEWEST_FIRST, transactions } from '../services/sparepart.js';
import { buildImportTemplate } from '../services/importTemplate.js';
import { commitImport, parseImport, planImport, summarize } from '../services/importUnits.js';
import { pageResult, paging, sorting, unitFilter } from '../services/query.js';
import { sendWorkbook } from '../utils/download.js';
import { escapeRegex, str } from '../utils/parse.js';

const PREVIEW_ROWS = 100;
const PREVIEW_MESSAGES = 200;
const SEARCH_LIMIT = 20;
const SEARCH_FIELDS = [...UNIT_FIELDS.map((f) => f.field), 'plat_key', 'location_address'].join(' ');
const SORTABLE = ['plat_no', 'unit_brand', 'unit_type', 'area', 'status', 'rider_name', 'ho_date', 'updatedAt'];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, done) => {
    if (/\.(xlsx|xls|csv)$/i.test(file.originalname)) done(null, true);
    else done(new HttpError(400, 'Hanya file .xlsx, .xls, atau .csv yang didukung.'));
  },
});

export const unitsRouter = Router();

/**
 * Autocomplete Nomor Polisi. Awalan dicari lewat index plat_key (cepat);
 * bila belum 20 hasil, dilengkapi dengan pencarian "mengandung".
 */
unitsRouter.get('/search', async (req, res) => {
  const key = plateKey(str(req.query.q)).slice(0, 15);
  const prefixFilter = key ? { plat_key: { $gte: key, $lt: `${key}￿` } } : {};
  const found = await Unit.find(prefixFilter).sort({ plat_key: 1 }).limit(SEARCH_LIMIT).select(SEARCH_FIELDS).lean();

  if (key && found.length < SEARCH_LIMIT) {
    const more = await Unit.find({ plat_key: new RegExp(escapeRegex(key)), _id: { $nin: found.map((u) => u._id) } })
      .sort({ plat_key: 1 })
      .limit(SEARCH_LIMIT - found.length)
      .select(SEARCH_FIELDS)
      .lean();
    found.push(...more);
  }
  res.json({ data: found });
});

/** Nilai unik untuk dropdown filter (master unit + isian dokumen). */
unitsRouter.get('/facets', async (req, res) => {
  const distinct = async (field) => {
    const lists = await Promise.all([
      Unit.distinct(field),
      ...Object.values(FORM_MODELS).map((model) => model.distinct(`units.${field}`)),
    ]);
    const values = lists.flat().map((v) => String(v ?? '').trim().toUpperCase()).filter(Boolean);
    return [...new Set(values)].sort();
  };
  const [areas, statuses, brands, categories] = await Promise.all(
    ['area', 'status', 'unit_brand', 'category'].map(distinct),
  );
  res.json({ areas, statuses, brands, categories });
});

unitsRouter.get('/template', async (req, res) => {
  await sendWorkbook(res, 'Template_Master_Unit.xlsx', await buildImportTemplate());
});

async function readUpload(req) {
  if (!req.file) throw new HttpError(400, 'Pilih file Excel atau CSV terlebih dahulu.');
  return planImport(parseImport(req.file.buffer, req.file.originalname));
}

unitsRouter.post('/import/preview', upload.single('file'), async (req, res) => {
  const parsed = await readUpload(req);
  res.json({
    fileName: parsed.fileName,
    sheetName: parsed.sheetName,
    columns: parsed.columns,
    summary: summarize(parsed),
    rows: parsed.rows.slice(0, PREVIEW_ROWS).map((r) => ({
      line: r.line,
      action: r.action,
      plat_no: r.plat_no,
      ...r.values,
    })),
    skipped: parsed.skipped.slice(0, PREVIEW_MESSAGES),
    warnings: parsed.warnings.slice(0, PREVIEW_MESSAGES),
  });
});

unitsRouter.post('/import/commit', upload.single('file'), async (req, res) => {
  const parsed = await readUpload(req);
  const result = await commitImport(parsed, { overwriteEmpty: str(req.body?.overwriteEmpty) === 'true' });
  res.json(result);
});

/** Semua informasi satu plat: data master yang diunggah, riwayat biaya sparepart, dan dokumen form. */
unitsRouter.get('/info', async (req, res) => {
  const key = plateKey(str(req.query.plat)).slice(0, 15);
  if (!key) throw new HttpError(400, 'Isi nomor polisi terlebih dahulu.');

  const { model, pipeline } = unionForms(FORM_KEYS, (formKey) => [
    { $match: { 'units.plat_key': key } },
    {
      $project: {
        form: { $literal: formKey },
        serialNo: 1,
        effectiveDate: 1,
        docStatus: { $ifNull: [`$${FORMS[formKey].statusField}`, ''] },
      },
    },
  ]);
  const [unit, rows, documents] = await Promise.all([
    Unit.findOne({ plat_key: key }).lean(),
    SparepartCost.aggregate([...transactions({ platKey: key }), NEWEST_FIRST]),
    model.aggregate([...pipeline, { $sort: { effectiveDate: -1 } }, { $limit: 50 }]),
  ]);
  const total = rows.reduce((sum, r) => sum + (r.biaya || 0), 0);
  res.json({ unit, documents, sparepart: { total, count: rows.length, rows: rows.slice(0, 50) } });
});

unitsRouter.get('/', async (req, res) => {
  const filter = unitFilter(req.query);
  const page = paging(req.query);
  const [data, total] = await Promise.all([
    Unit.find(filter).sort(sorting(req.query, SORTABLE, 'updatedAt')).skip(page.skip).limit(page.limit).lean(),
    Unit.countDocuments(filter),
  ]);
  res.json(pageResult(data, total, page));
});

unitsRouter.get('/:id', async (req, res) => {
  const unit = mongoose.isValidObjectId(req.params.id) ? await Unit.findById(req.params.id).lean() : null;
  if (!unit) throw new HttpError(404, 'Unit tidak ditemukan.');
  res.json(unit);
});

// Ringkasan, grafik, dan tabel gabungan. Semua angka dihitung dengan aggregation di MongoDB.
import { Router } from 'express';
import { FORMS, FORM_KEYS, toDateInput } from '@fm/shared';
import { FORM_MODELS } from '../models/forms.js';
import { Unit } from '../models/Unit.js';
import {
  EMPTY_LABEL,
  clean,
  combinedBranch,
  countBy,
  countDocsByUnit,
  toSeries,
  unionForms,
} from '../services/aggregate.js';
import { documentFilter, pageResult, paging, sorting, unitFilter } from '../services/query.js';
import { COMBINED_COLUMNS, excelTable, wordTable } from '../services/tableExport.js';
import { sendFile, sendWorkbook } from '../utils/download.js';
import { str } from '../utils/parse.js';
import { describeFilters } from './forms.js';

const EXPORT_LIMIT = 20000;
const WORD_LIMIT = 2000;
const SORTABLE = ['serialNo', 'effectiveDate', 'createdAt', 'form', 'units.plat_no', 'units.area', 'units.status'];

export const dashboardRouter = Router();

const selectedForms = (query) => (Object.hasOwn(FORMS, str(query.form)) ? [str(query.form)] : FORM_KEYS);

dashboardRouter.get('/summary', async (req, res) => {
  const { dateFrom, dateTo, area, status } = req.query;
  const shared = { dateFrom, dateTo, area, status };

  const [units] = await Unit.aggregate([
    { $match: unitFilter(shared) },
    {
      $facet: {
        total: [{ $count: 'count' }],
        byStatus: countBy(clean('$status')),
        areas: [{ $match: { area: { $nin: ['', null] } } }, { $group: { _id: clean('$area') } }, { $count: 'count' }],
      },
    },
  ]);

  const forms = await Promise.all(
    FORM_KEYS.map(async (key) => {
      const [result] = await FORM_MODELS[key].aggregate([
        { $match: documentFilter(shared, key) },
        { $facet: { total: [{ $count: 'count' }], byStatus: countBy({ $ifNull: [`$${FORMS[key].statusField}`, ''] }) } },
      ]);
      return {
        key,
        menu: FORMS[key].menu,
        total: result.total[0]?.count ?? 0,
        byStatus: Object.fromEntries(result.byStatus.map((r) => [r._id || 'kosong', r.count])),
      };
    }),
  );

  res.json({
    totalUnits: units.total[0]?.count ?? 0,
    totalAreas: units.areas[0]?.count ?? 0,
    unitStatus: toSeries(units.byStatus),
    forms,
  });
});

const DIMENSIONS = { area: 'area', status: 'status', brand: 'unit_brand', category: 'category' };

dashboardRouter.get('/charts', async (req, res) => {
  const source = str(req.query.source) === 'dokumen' ? 'dokumen' : 'unit';
  const { dateFrom, dateTo, area, status } = req.query;
  const shared = { dateFrom, dateTo, area, status };

  let result;
  if (source === 'unit') {
    const facets = Object.fromEntries(
      Object.entries(DIMENSIONS).map(([name, field]) => [name, countBy(clean(`$${field}`))]),
    );
    [result] = await Unit.aggregate([{ $match: unitFilter(shared) }, { $facet: facets }]);
  } else {
    const facets = Object.fromEntries(
      Object.entries(DIMENSIONS).map(([name, field]) => [name, countDocsByUnit(field)]),
    );
    const { model, pipeline } = unionForms(FORM_KEYS, combinedBranch(shared));
    [result] = await model.aggregate([...pipeline, { $facet: facets }]);
  }

  res.json({
    source,
    emptyLabel: EMPTY_LABEL,
    ...Object.fromEntries(Object.keys(DIMENSIONS).map((name) => [name, toSeries(result[name])])),
  });
});

dashboardRouter.get('/documents', async (req, res) => {
  const page = paging(req.query);
  const { model, pipeline } = unionForms(selectedForms(req.query), combinedBranch(req.query));
  const [result] = await model.aggregate([
    ...pipeline,
    {
      $facet: {
        data: [{ $sort: sorting(req.query, SORTABLE) }, { $skip: page.skip }, { $limit: page.limit }],
        total: [{ $count: 'count' }],
      },
    },
  ]);
  res.json(pageResult(result.data, result.total[0]?.count ?? 0, page));
});

async function exportRows(query, limit) {
  const { model, pipeline } = unionForms(selectedForms(query), combinedBranch(query));
  return model.aggregate([...pipeline, { $sort: sorting(query, SORTABLE) }, { $limit: limit }]).allowDiskUse(true);
}

function exportInfo(query) {
  const rows = describeFilters(query, null);
  if (Object.hasOwn(FORMS, str(query.form))) rows.unshift(['Jenis form', FORMS[str(query.form)].menu]);
  return rows;
}

dashboardRouter.get('/documents/export.xlsx', async (req, res) => {
  const rows = await exportRows(req.query, EXPORT_LIMIT);
  const workbook = excelTable({ title: 'Gabungan Dokumen', columns: COMBINED_COLUMNS, rows, info: exportInfo(req.query) });
  await sendWorkbook(res, `Dashboard_Dokumen_${toDateInput(new Date())}.xlsx`, workbook);
});

dashboardRouter.get('/documents/export.docx', async (req, res) => {
  const rows = await exportRows(req.query, WORD_LIMIT);
  const info = exportInfo(req.query);
  if (rows.length === WORD_LIMIT) info.push(['Catatan', `Dibatasi ${WORD_LIMIT} data pertama. Gunakan export Excel untuk semua data.`]);
  const buffer = await wordTable({ title: 'Laporan Gabungan Dokumen', columns: COMBINED_COLUMNS, rows, info });
  sendFile(res, `Dashboard_Dokumen_${toDateInput(new Date())}.docx`, 'docx', buffer);
});

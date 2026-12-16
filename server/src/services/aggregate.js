// Aggregation untuk statistik, grafik, dan tabel gabungan.
import { FORMS } from '@fm/shared';
import { FORM_MODELS } from '../models/forms.js';
import { documentFilter } from './query.js';

export const EMPTY_LABEL = 'Tidak diisi';

/** Nilai dimensi diseragamkan: tanpa spasi tepi, huruf besar. */
export const clean = (expression) => ({ $toUpper: { $trim: { input: { $ifNull: [expression, ''] } } } });

export const countBy = (expression) => [
  { $group: { _id: expression, count: { $sum: 1 } } },
  { $sort: { count: -1, _id: 1 } },
];

/** Jumlah DOKUMEN per nilai field unit (satu dokumen dihitung sekali per nilai). */
export const countDocsByUnit = (field) => [
  { $unwind: { path: '$units', preserveNullAndEmptyArrays: true } },
  { $group: { _id: { label: clean(`$units.${field}`), doc: '$_id' } } },
  ...countBy('$_id.label'),
];

export const toSeries = (rows = []) => rows.map((r) => ({ label: r._id || EMPTY_LABEL, value: r.count }));

/**
 * Aggregate gabungan beberapa koleksi form memakai $unionWith.
 * `branch(key)` menghasilkan pipeline untuk satu koleksi.
 */
export function unionForms(keys, branch) {
  const [first, ...rest] = keys;
  const pipeline = [
    ...branch(first),
    ...rest.map((key) => ({ $unionWith: { coll: FORM_MODELS[key].collection.name, pipeline: branch(key) } })),
  ];
  return { model: FORM_MODELS[first], pipeline };
}

export const combinedBranch = (query) => (key) => [
  { $match: documentFilter(query, key) },
  {
    $project: {
      form: { $literal: key },
      serialNo: 1,
      effectiveDate: 1,
      createdAt: 1,
      createdBy: 1,
      units: 1,
      docStatus: { $ifNull: [`$${FORMS[key].statusField}`, ''] },
    },
  },
];

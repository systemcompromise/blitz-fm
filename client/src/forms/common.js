// Fungsi bantu untuk state editor form.
import { toDateInput, toDateTimeInput } from '@fm/shared';

export const today = () => toDateInput(new Date());
export const now = () => toDateTimeInput(new Date());

export const blank = (keys) => Object.fromEntries(keys.map((k) => [k, '']));

/** Salinan objek dengan strings; nilai null/undefined menjadi ''. */
export const strings = (source, keys) => Object.fromEntries(keys.map((k) => [k, source?.[k] == null ? '' : String(source[k])]));

/** Ubah nilai bersarang tanpa memutasi: setPath(obj, ['items', 'charger', 'tipe'], 'x'). */
export function setPath(source, [head, ...rest], value) {
  const copy = Array.isArray(source) ? [...source] : { ...source };
  copy[head] = rest.length ? setPath(source?.[head] ?? (typeof rest[0] === 'number' ? [] : {}), rest, value) : value;
  return copy;
}

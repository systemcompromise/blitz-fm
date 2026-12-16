/** Nilai unik dari semua unit dalam dokumen. */
export const unitValues = (doc, pick) => [...new Set((doc.units ?? []).map(pick).filter(Boolean))];

/** "BEKASI, DEPOK +2" */
export function shortList(values, max = 2) {
  if (!values.length) return '–';
  const shown = values.slice(0, max).join(', ');
  return values.length > max ? `${shown} +${values.length - max}` : shown;
}

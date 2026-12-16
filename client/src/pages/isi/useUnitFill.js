// Isi otomatis tipe/warna dari hasil cek plat; ketikan sendiri tidak ditimpa.
import { useRef } from 'react';
import { usePublicForm } from './fields.jsx';

const FIELDS = ['unit_brand', 'unit_type', 'unit_colour'];

export function useUnitFill() {
  const { update } = usePublicForm();
  const filled = useRef({}); // nilai otomatis terakhir per baris unit

  return (rid) => (unit) => {
    const before = filled.current[rid] ?? {};
    filled.current[rid] = unit ?? {};
    update((data) => ({
      ...data,
      units: data.units.map((row) => {
        if (row.rid !== rid) return row;
        const next = { ...row };
        for (const field of FIELDS) if (!next[field] || next[field] === before[field]) next[field] = unit?.[field] ?? '';
        return next;
      }),
    }));
  };
}

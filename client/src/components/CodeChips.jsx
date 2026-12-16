// Pilihan kode kondisi satu sisi unit (boleh lebih dari satu).
import { Check } from 'lucide-react';
import { KODE_TAMPAK, TANPA_KERUSAKAN } from '@fm/shared';

export default function CodeChips({ label, value = [], onChange }) {
  const toggle = (code) => {
    if (value.includes(code)) return onChange(value.filter((c) => c !== code));
    // "Tidak ada kerusakan" tidak digabung dengan kode lain.
    if (code === TANPA_KERUSAKAN) return onChange([code]);
    return onChange([...value.filter((c) => c !== TANPA_KERUSAKAN), code]);
  };

  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {KODE_TAMPAK.map((code) => {
        const active = value.includes(code);
        return (
          <button
            key={code}
            type="button"
            aria-pressed={active}
            onClick={() => toggle(code)}
            className={`inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-full border px-3 py-1.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
              active ? 'border-brand-600 bg-brand-600 font-medium text-white' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {active && <Check className="size-3.5" aria-hidden="true" />}
            {code}
          </button>
        );
      })}
    </div>
  );
}

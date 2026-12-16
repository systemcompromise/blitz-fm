// Komponen dasar antarmuka.
import { Circle, CircleCheck, CircleX, LoaderCircle, Send, TriangleAlert } from 'lucide-react';
import { useId } from 'react';

export function Button({ variant = 'secondary', size, icon: Icon, loading, children, className = '', type = 'button', ...props }) {
  return (
    <button
      type={type}
      className={`btn btn-${variant} ${size === 'sm' ? 'btn-sm' : ''} ${className}`}
      {...props}
      disabled={props.disabled || loading}
    >
      {loading ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : Icon && <Icon className="size-4" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function Spinner({ label = 'Memuat…' }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-muted" role="status">
      <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
      {label}
    </span>
  );
}

export const PageLoader = () => (
  <div className="flex min-h-64 items-center justify-center">
    <Spinner />
  </div>
);

export function ErrorBox({ error, onRetry }) {
  if (!error) return null;
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm">
      <span className="flex items-center gap-2">
        <CircleX className="size-4 shrink-0 text-critical" aria-hidden="true" />
        {error.message}
      </span>
      {onRetry && (
        <Button size="sm" onClick={onRetry}>
          Coba lagi
        </Button>
      )}
    </div>
  );
}

export function PageHeader({ title, subtitle, back, children }) {
  return (
    <header className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        {back}
        <h1 className="text-xl font-semibold text-balance sm:text-2xl">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
      </div>
      {children && <div className="flex shrink-0 flex-wrap gap-2">{children}</div>}
    </header>
  );
}

export function Section({ title, description, actions, children }) {
  return (
    <section className="card p-4 sm:p-5">
      {(title || actions) && (
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">{title}</h2>
            {description && <p className="text-sm text-muted">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function Field({ label, hint, className = '', children }) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function TextInput({ value, onChange, options, ...props }) {
  const listId = useId();
  return (
    <>
      <input className="control" value={value ?? ''} onChange={(e) => onChange?.(e.target.value)} list={options ? listId : undefined} {...props} />
      {options && (
        <datalist id={listId}>
          {options.map((o) => (
            <option key={o} value={o} />
          ))}
        </datalist>
      )}
    </>
  );
}

export const TextArea = ({ value, onChange, rows = 2, ...props }) => (
  <textarea className="control" rows={rows} value={value ?? ''} onChange={(e) => onChange?.(e.target.value)} {...props} />
);

export function Select({ value, onChange, options, placeholder, ...props }) {
  return (
    <select className="control" value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...props}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

/** Pilihan tombol. Semua isian opsional: klik pilihan aktif sekali lagi untuk mengosongkan. */
export function Segmented({ label, options, value, onChange, clearable = true, className = '' }) {
  return (
    <div role="group" aria-label={label} className={`inline-flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 ${className}`}>
      {options.map((o) => {
        const active = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(active && clearable ? '' : o.value)}
            className={`min-h-9 flex-1 cursor-pointer rounded-md px-3 py-1.5 text-sm whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
              active ? 'bg-brand-600 font-medium text-white shadow-sm' : 'text-slate-700 hover:bg-white'
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Choice({ label, ...props }) {
  return (
    <div className="min-w-0">
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      <Segmented label={label} {...props} />
    </div>
  );
}

/* Status selalu memakai ikon + teks, tidak hanya warna. */
const STATUS_STYLE = {
  layak: ['good', CircleCheck],
  perbaikan: ['warning', TriangleAlert],
  rusak: ['critical', CircleX],
  draft: ['neutral', Circle],
  dikirim: ['info', Send],
  diterima: ['good', CircleCheck],
  baik: ['good', CircleCheck],
  ada_kerusakan: ['critical', CircleX],
  belum: ['neutral', Circle],
  tidak_ada: ['warning', TriangleAlert],
};

const TONES = {
  good: ['bg-green-50 border-green-200', 'text-good'],
  warning: ['bg-amber-50 border-amber-200', 'text-amber-500'],
  critical: ['bg-red-50 border-red-200', 'text-critical'],
  info: ['bg-brand-50 border-brand-100', 'text-brand-600'],
  neutral: ['bg-slate-50 border-slate-200', 'text-slate-400'],
};

export function StatusBadge({ value, label }) {
  if (!value) return <span className="text-muted">–</span>;
  const [tone, Icon] = STATUS_STYLE[value] ?? ['neutral', Circle];
  const [box, iconColor] = TONES[tone];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${box}`}>
      <Icon className={`size-3.5 ${iconColor}`} aria-hidden="true" />
      {label}
    </span>
  );
}

export function StatCard({ label, value, note, onClick, active }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      aria-pressed={onClick ? active : undefined}
      className={`card flex min-w-0 flex-col items-start p-4 text-left ${onClick ? 'cursor-pointer hover:border-brand-500' : ''} ${active ? 'border-brand-500 ring-2 ring-brand-100' : ''}`}
    >
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold break-words">{value}</p>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </Tag>
  );
}

export const formatNumber = (n) => Number(n ?? 0).toLocaleString('id-ID');

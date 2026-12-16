// Input / ubah biaya sparepart satu unit.
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { formatPlate, formatRupiah, parseRupiah, plateKey, toDateInput } from '@fm/shared';
import NopolAutocomplete from '../../components/NopolAutocomplete.jsx';
import PartPicker from '../../components/PartPicker.jsx';
import UnitHistory from '../../components/UnitHistory.jsx';
import { Button, ErrorBox, Field, PageHeader, PageLoader, Section, TextInput } from '../../components/ui.jsx';
import { useToast } from '../../context/feedback.jsx';
import { useDebounce, useFetch, useTitle, useUnsavedGuard } from '../../hooks/index.js';
import { api } from '../../lib/api.js';

let rowSequence = 0;
const newRow = (row = {}) => ({ rid: ++rowSequence, kode: '', nama: '', qty: '1', harga: '', ...row });
const subtotal = (row) => (Number(row.qty) > 0 ? Number(row.qty) : 1) * (parseRupiah(row.harga) || 0);

const toState = (doc) => ({
  plat_no: doc.plat_no,
  tanggal: toDateInput(doc.tanggal),
  mekanik: doc.mekanik ?? '',
  keterangan: doc.keterangan ?? '',
  items: doc.items.map((i) => newRow({ kode: i.kode, nama: i.nama, qty: String(i.qty), harga: formatRupiah(i.harga) })),
});

/** Data unit dari master untuk plat yang sedang diisi. */
function UnitSummary({ plate }) {
  const key = useDebounce(plateKey(plate), 500);
  const { data, settled } = useFetch(key.length >= 4 ? '/units/info' : null, { plat: key });
  if (!settled || key !== plateKey(plate) || !data) return null;
  const u = data.unit;
  if (!u) return <p className="mt-2 text-xs text-muted">Plat ini tidak ada di data master unit. Biaya tetap bisa dicatat.</p>;
  return (
    <p className="mt-2 text-sm text-slate-700">
      {[u.unit_brand, u.unit_type, u.unit_colour, u.rider_name, u.area, u.status].filter(Boolean).join(' · ')}
    </p>
  );
}

export default function CostForm() {
  const { id } = useParams();
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [value, setValue] = useState(() =>
    id ? null : { plat_no: formatPlate(search.get('plat') ?? ''), tanggal: toDateInput(new Date()), mekanik: '', keterangan: '', items: [newRow()] },
  );
  const [serialNo, setSerialNo] = useState('');
  const [loadError, setLoadError] = useState(null);
  const [saving, setSaving] = useState(false);
  const dirty = useRef(false);
  const parts = useFetch('/sparepart').data?.data ?? [];
  const title = id ? `Edit ${serialNo || 'biaya'}` : 'Input Biaya Sparepart';
  useTitle(title);
  useUnsavedGuard(dirty);

  useEffect(() => {
    if (!id) return undefined;
    const controller = new AbortController();
    api(`/sparepart/biaya/${id}`, { signal: controller.signal })
      .then((doc) => {
        setValue(toState(doc));
        setSerialNo(doc.serialNo);
      })
      .catch((error) => error.name !== 'AbortError' && setLoadError(error));
    return () => controller.abort();
  }, [id]);

  const update = useCallback((change) => {
    setValue((current) => ({ ...current, ...change(current) }));
    dirty.current = true;
  }, []);
  const set = (key) => (v) => update(() => ({ [key]: v }));
  const patch = (rid, changes) => update((current) => ({ items: current.items.map((r) => (r.rid === rid ? { ...r, ...changes } : r)) }));

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const doc = await api(id ? `/sparepart/biaya/${id}` : '/sparepart/biaya', { method: id ? 'PUT' : 'POST', body: value });
      dirty.current = false;
      toast.success(`Biaya ${doc.plat_no} disimpan (${doc.serialNo}).`);
      navigate('/sparepart', { replace: true });
    } catch (error) {
      toast.error(error.message);
      setSaving(false);
    }
  };

  const blockImplicitSubmit = (event) => {
    if (event.key === 'Enter' && event.target.tagName === 'INPUT') event.preventDefault();
  };

  if (loadError) return <ErrorBox error={loadError} />;
  if (!value) return <PageLoader />;

  const unit = plateKey(value.plat_no);
  return (
    <form onSubmit={submit} onKeyDown={blockImplicitSubmit} autoComplete="off" noValidate>
      <PageHeader
        title={title}
        subtitle="Pilih Nomor Polisi, lalu sparepart yang dipakai. Harga terisi dari daftar harga."
        back={
          <Link to="/sparepart" className="mb-1 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
            <ArrowLeft className="size-4" aria-hidden="true" /> Sparepart Cost
          </Link>
        }
      />
      <div className="space-y-4">
        <Section title="Unit">
          <label htmlFor="biaya-nopol" className="mb-1 block text-sm font-medium text-slate-700">
            Nomor Polisi
          </label>
          <NopolAutocomplete id="biaya-nopol" value={value.plat_no} onChange={set('plat_no')} onSelect={(master) => set('plat_no')(master.plat_no)} />
          <UnitSummary plate={value.plat_no} />
          {unit && <UnitHistory plate={value.plat_no} />}
        </Section>

        <Section title="Sparepart">
          <div className="space-y-3">
            {value.items.map((row, index) => (
              <fieldset key={row.rid} className="min-w-0 rounded-lg border border-slate-200 p-3">
                <legend className="px-1 text-sm font-semibold">Item {index + 1}</legend>
                <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_6rem_10rem]">
                  <div className="min-w-0">
                    <span className="mb-1 block text-sm font-medium text-slate-700">Sparepart</span>
                    <PartPicker
                      label="Sparepart"
                      parts={parts}
                      kode={row.kode}
                      name={row.nama}
                      onPick={(part) => patch(row.rid, { kode: part?.kode ?? '', nama: part?.nama ?? '', harga: part ? formatRupiah(part.harga) : '' })}
                      onName={(nama) => patch(row.rid, { nama })}
                    />
                  </div>
                  <Field label="Jumlah">
                    <TextInput type="number" min="1" inputMode="numeric" value={row.qty} onChange={(qty) => patch(row.rid, { qty })} />
                  </Field>
                  <Field label="Harga Satuan (Rp)">
                    <TextInput value={row.harga} inputMode="numeric" onChange={(harga) => patch(row.rid, { harga })} onBlur={() => patch(row.rid, { harga: formatRupiah(parseRupiah(row.harga)) })} />
                  </Field>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-sm">
                    Subtotal: <strong>Rp {formatRupiah(subtotal(row))}</strong>
                  </span>
                  {value.items.length > 1 && (
                    <Button size="sm" variant="ghost" icon={Trash2} className="!text-critical" onClick={() => update((current) => ({ items: current.items.filter((r) => r.rid !== row.rid) }))}>
                      Hapus item {index + 1}
                    </Button>
                  )}
                </div>
              </fieldset>
            ))}
          </div>
          <Button className="mt-3" icon={Plus} onClick={() => update((current) => ({ items: [...current.items, newRow()] }))}>
            Tambah sparepart
          </Button>
          <p className="mt-3 border-t border-slate-200 pt-3 text-right text-base">
            Total: <strong>Rp {formatRupiah(value.items.reduce((sum, row) => sum + (row.kode || row.nama ? subtotal(row) : 0), 0))}</strong>
          </p>
        </Section>

        <Section title="Keterangan">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Tanggal">
              <TextInput type="date" value={value.tanggal} onChange={set('tanggal')} />
            </Field>
            <Field label="Mekanik">
              <TextInput value={value.mekanik} onChange={set('mekanik')} />
            </Field>
            <Field label="Keterangan" className="sm:col-span-2">
              <TextInput value={value.keterangan} onChange={set('keterangan')} />
            </Field>
          </div>
        </Section>
      </div>
      <div className="sticky bottom-0 z-10 -mx-4 mt-4 flex justify-end gap-2 border-t border-slate-200 bg-white/95 p-3 backdrop-blur sm:-mx-6 sm:px-6">
        <Button onClick={() => navigate('/sparepart')}>Batal</Button>
        <Button type="submit" variant="primary" loading={saving} className="min-w-32">
          Simpan
        </Button>
      </div>
    </form>
  );
}

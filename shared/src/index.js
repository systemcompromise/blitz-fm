// Konstanta dan fungsi murni yang dipakai server maupun client.

export const UTC_OFFSET_MS = 7 * 60 * 60 * 1000; // WIB

export const PERUSAHAAN_PENGIRIM = 'PT BLITZ ELECTRIC MOBILITY';
export const PERUSAHAAN_PENERIMA = 'PT CHARGED TECH INDONESIA';
export const LOKASI_TUJUAN_DEFAULT =
  'PT Charged Tech Indonesia, Kawasan Industri dan Pergudangan Cikupamas, Jl. Bhumimas IV No. 8, Kabupaten Tangerang';

/* ------------------------------------------------------------------ pilihan */

export const KESIMPULAN = [
  { value: 'layak', label: 'Layak/Baik' },
  { value: 'perbaikan', label: 'Perlu Perbaikan' },
  { value: 'rusak', label: 'Rusak' },
];

export const STATUS_SURAT = [
  { value: 'draft', label: 'Draft' },
  { value: 'dikirim', label: 'Dikirim' },
  { value: 'diterima', label: 'Diterima' },
];

export const HASIL_PERIKSA = [
  { value: 'baik', label: 'Semua Baik' },
  { value: 'ada_kerusakan', label: 'Ada Kerusakan' },
  { value: 'belum', label: 'Belum Diperiksa' },
];

export const YA_TIDAK = [
  { value: 'ya', label: 'Ya' },
  { value: 'tidak', label: 'Tidak' },
];

export const ADA_TIDAK = [
  { value: 'ada', label: 'Ada' },
  { value: 'tidak', label: 'Tidak Ada' },
];

export const KONDISI_DITERIMA = [
  { value: 'SB', label: 'SB (Sangat Baik)' },
  { value: 'B', label: 'B (Baik)' },
  { value: 'KB', label: 'KB (Kurang Baik)' },
];

export const KONDISI_KOMPONEN = [
  { value: 'baik', label: 'Baik' },
  { value: 'rusak', label: 'Rusak' },
  { value: 'tidak_ada', label: 'Tidak Ada' },
];

export const KODE_KERUSAKAN = ['Baret', 'Retak', 'Penyok', 'Pecah', 'Hilang'];
export const TINDAKAN = ['Ganti', 'Perbaiki'];
export const TIPE_UNIT_FORM3 = ['Maleo', 'Rimau'];

/* -------------------------------------------------------------- item form */

export const FORM1_ITEMS = [
  { key: 'baterai1', tpl: 'b1', label: 'Baterai 1' },
  { key: 'baterai2', tpl: 'b2', label: 'Baterai 2' },
  { key: 'charger', tpl: 'ch', label: 'Charger' },
  { key: 'bpkb', tpl: 'bp', label: 'BPKB' },
  { key: 'stnk', tpl: 'st', label: 'STNK' },
];

// Urutan harus sama dengan baris di template Word.
export const FISIK_ITEMS = [
  { key: 'rangka', label: 'Rangka (Frame)' },
  { key: 'cover', label: 'Cover Depan & Samping (Kiri / Kanan)' },
  { key: 'windshield', label: 'Windshield' },
  { key: 'speedometer', label: 'Display Speedometer' },
  { key: 'saklar', label: 'Saklar (kanan & kiri)' },
  { key: 'kunciKontak', label: 'Kunci Kontak (Ignition Switch)' },
  { key: 'tuasRem', label: 'Tuas Rem (Kiri / Kanan)' },
  { key: 'rem', label: 'Rem Depan & Belakang (Cakram & Kampas)' },
  { key: 'suspensi', label: 'Suspensi Depan & Belakang' },
  { key: 'setang', label: 'Setang & Komstir' },
  { key: 'ban', label: 'Ban & Velg / Bearing (Depan & Belakang)' },
  { key: 'jok', label: 'Jok (Seat)' },
  { key: 'spakbor', label: 'Spakbor (Depan / Belakang) & Cover Swing Arm' },
  { key: 'standar', label: 'Standar (Samping & Tengah)' },
  { key: 'spion', label: 'Spion (Kiri / Kanan)' },
  { key: 'behel', label: 'Behel / Boks Belakang' },
  { key: 'pelat', label: 'Pelat Nomor (Depan & Belakang)' },
];

export const KELISTRIKAN_ITEMS = [
  { key: 'lampuDepan', label: 'Lampu Depan' },
  { key: 'lampuBelakang', label: 'Lampu Belakang' },
  { key: 'seinDepan', label: 'Lampu Sein Depan' },
  { key: 'seinBelakang', label: 'Lampu Sein Belakang' },
  { key: 'indikator', label: 'Indikator Speedometer' },
  { key: 'mcb', label: 'MCB' },
  { key: 'controller', label: 'Controller' },
  { key: 'klakson', label: 'Klason' },
  { key: 'remote', label: 'Remote' },
  { key: 'sensor', label: 'Sensor' },
  { key: 'hubMotor', label: 'Hub Motor' },
  { key: 'iot', label: 'IOT' },
];

/* ------------------------------------------------------------------- form */

export const FORMS = {
  form1: {
    key: 'form1',
    prefix: 'FM1',
    filePrefix: 'FORM1',
    menu: 'Form Kelengkapan',
    title: 'Form Kelengkapan (Baterai, Charger, BPKB dan STNK)',
    multiUnit: false,
    statusField: 'kesimpulan',
    statusLabel: 'Kesimpulan Kondisi',
    statusAll: 'Semua kesimpulan',
    statusOptions: KESIMPULAN,
  },
  form2: {
    key: 'form2',
    prefix: 'FM2',
    filePrefix: 'FORM2',
    menu: 'Surat Jalan',
    title: 'Surat Jalan (PT Blitz Electric Mobility dan PT Charged Tech Indonesia)',
    multiUnit: true,
    statusField: 'statusDokumen',
    statusLabel: 'Status Pengiriman',
    statusAll: 'Semua pengiriman',
    statusOptions: STATUS_SURAT,
  },
  form3: {
    key: 'form3',
    prefix: 'FM3',
    filePrefix: 'FORM3',
    menu: 'Pemeriksaan & Serah Terima',
    title: 'Formulir Terpadu Pemeriksaan, Pengiriman, dan Serah Terima Aset (Unit Kendaraan)',
    multiUnit: false,
    statusField: 'hasil',
    statusLabel: 'Hasil Pemeriksaan',
    statusAll: 'Semua hasil',
    statusOptions: HASIL_PERIKSA,
  },
};

export const FORM_KEYS = Object.keys(FORMS);

export function labelOf(options, value, empty = '') {
  if (!value) return empty;
  return options.find((o) => o.value === value)?.label ?? value;
}

/* ------------------------------------------------------------------- unit */

// Field unit yang disalin ke dokumen saat Nomor Polisi dipilih (tetap bisa diedit).
export const UNIT_FIELDS = [
  { field: 'plat_no', label: 'Nomor Polisi' },
  { field: 'unit_brand', label: 'Brand' },
  { field: 'unit_type', label: 'Tipe / Model' },
  { field: 'unit_colour', label: 'Warna' },
  { field: 'vin', label: 'No. Rangka (VIN)' },
  { field: 'no_motor', label: 'No. Motor' },
  { field: 'imei', label: 'IMEI' },
  { field: 'rider_name', label: 'Nama Rider' },
  { field: 'no_telepon', label: 'No. Telepon' },
  { field: 'area', label: 'Area' },
  { field: 'category', label: 'Kategori' },
  { field: 'project', label: 'Project' },
  { field: 'status', label: 'Status Unit' },
  { field: 'battery_type', label: 'Tipe Baterai' },
  { field: 'voltage_v', label: 'Tegangan (V)' },
  { field: 'capacity_ah', label: 'Kapasitas (Ah)' },
  { field: 'battery_id_1', label: 'ID Baterai 1' },
  { field: 'battery_id_2', label: 'ID Baterai 2' },
];

// Kolom impor master unit, urut sesuai spesifikasi.
// type: plat | text | date | id (angka panjang, wajib string) | latlng
export const IMPORT_COLUMNS = [
  ['PLAT NO', 'plat_no', 'plat'],
  ['UNIT BRAND', 'unit_brand'],
  ['UNIT TYPE', 'unit_type'],
  ['UNIT COLOUR', 'unit_colour'],
  ['VIN', 'vin', 'code'],
  ['NO MOTOR', 'no_motor', 'code'],
  ['IMEI', 'imei', 'id'],
  ['HO DATE', 'ho_date', 'date'],
  ['RIDER NAME', 'rider_name'],
  ['GENDER', 'gender'],
  ['NO TELEPON', 'no_telepon', 'id'],
  ['NIK', 'nik', 'id'],
  ['SIM', 'sim', 'id'],
  ['CATEGORY', 'category'],
  ['PROJECT', 'project'],
  ['PIC', 'pic'],
  ['AREA', 'area'],
  ['RELEASE DATE', 'release_date', 'date'],
  ['RETURN DATE', 'return_date', 'date'],
  ['USAGE DURATION', 'usage_duration'],
  ['INSTALLMENT', 'installment'],
  ['RENTAL VENDOR', 'rental_vendor'],
  ['RENTAL FEE', 'rental_fee'],
  ['PAYMENT PERIOD', 'payment_period'],
  ['PAYMENT NOTES', 'payment_notes'],
  ['STATUS', 'status'],
  ['VALIDATION STATUS', 'validation_status'],
  ['REMARKS UNIT', 'remarks_unit'],
  ['DAMAGE DESCRIPTION', 'damage_description'],
  ['DAMAGE COST', 'damage_cost'],
  ['CITY', 'city'],
  ['LOCATION ADDRESS', 'location_address'],
  ['SUPPORTING DOCUMENTS', 'supporting_documents'],
  ['REMAKS', 'remaks'],
  ['ADDITIONAL REMARKS', 'additional_remarks'],
  ['PRIMARY REMARKS', 'primary_remarks'],
  ['INITIAL REMARKS', 'initial_remarks'],
  ['KEY STATUS', 'key_status'],
  ['VEHICLE REGISTRATION STATUS', 'vehicle_registration_status'],
  ['OWNERSHIP', 'ownership'],
  ['AGE', 'age'],
  ['BATTERY TYPE', 'battery_type'],
  ['VOLTAGE (V)', 'voltage_v'],
  ['CAPACITY (Ah)', 'capacity_ah'],
  ['ENERGY CAPACITY (kWh)', 'energy_capacity_kwh'],
  ['BATTERY ID 1', 'battery_id_1', 'code'],
  ['BATTERY ID 2', 'battery_id_2', 'code'],
  ['BATTERY SYSTEM', 'battery_system'],
  ['LAST LOCATION', 'last_location', 'latlng'],
  ['STATUS FOLLOW UP', 'status_follow_up'],
  ['BUKTI KEBERADAAN UNIT', 'bukti_keberadaan_unit'],
  ['STATUS RECOVERY UNIT', 'status_recovery_unit'],
  ['BUKTI RECOVERY UNIT', 'bukti_recovery_unit'],
].map(([header, field, type = 'text']) => ({ header, field, type }));

/* ---------------------------------------------------------------- helpers */

/** Kunci pencarian plat: huruf besar tanpa spasi/tanda baca. */
export function plateKey(raw) {
  return String(raw ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** Bentuk tampilan seragam: "b1234xyz" -> "B 1234 XYZ". */
export function formatPlate(raw) {
  return plateKey(raw)
    .replace(/([A-Z])(?=\d)/g, '$1 ')
    .replace(/(\d)(?=[A-Z])/g, '$1 ');
}

const pad = (n) => String(n).padStart(2, '0');

function wib(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Date(date.getTime() + UTC_OFFSET_MS);
}

/** 16/12/2026 */
export function formatTanggal(value) {
  const d = wib(value);
  return d ? `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}` : '';
}

/** 16/12/2026 14:30 */
export function formatTanggalJam(value) {
  const d = wib(value);
  return d ? `${formatTanggal(value)} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}` : '';
}

/** Nilai untuk <input type="date">. */
export function toDateInput(value) {
  const d = wib(value);
  return d ? d.toISOString().slice(0, 10) : '';
}

/** Nilai untuk <input type="datetime-local"> dalam WIB. */
export function toDateTimeInput(value) {
  const d = wib(value);
  return d ? d.toISOString().slice(0, 16) : '';
}

export function formatRupiah(value) {
  if (value === null || value === undefined || value === '') return '';
  const n = Number(value);
  return Number.isFinite(n) ? n.toLocaleString('id-ID') : String(value);
}

/** "Rp 1.500.000" -> 1500000 (titik = ribuan, koma = desimal); null bila kosong. */
export function parseRupiah(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  const cleaned = String(value ?? '').replace(/[^\d,-]/g, '').replace(',', '.');
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

/* ------------------------------------------------------------- form publik */

// Sisi unit pada diagram halaman terakhir Form 3.
export const TAMPAK_ITEMS = [
  { key: 'depan', label: 'Depan' },
  { key: 'belakang', label: 'Belakang' },
  { key: 'kanan', label: 'Kanan' },
  { key: 'kiri', label: 'Kiri' },
  { key: 'atas', label: 'Atas' },
];
export const TANPA_KERUSAKAN = 'Tidak ada kerusakan';
export const KODE_TAMPAK = [TANPA_KERUSAKAN, ...KODE_KERUSAKAN];

export const FOTO_MAKS_BYTE = 3 * 1024 * 1024;
/** Nilai `createdBy` untuk dokumen dari form publik (tanpa login). */
export const SUMBER_PUBLIK = 'publik';

const CHECK_GROUPS = [
  ['fisik', FISIK_ITEMS],
  ['kelistrikan', KELISTRIKAN_ITEMS],
];

/**
 * Semua tempat foto per form, urut sesuai dokumen cetak.
 * `signature: true` = foto tanda tangan & stempel (ditempel di kolom tanda tangan, tidak diberi nomor).
 */
export function photoSlots(formKey) {
  if (formKey === 'form1') return FORM1_ITEMS.map((i) => ({ slot: `item.${i.key}`, label: i.label }));
  if (formKey === 'form2') {
    return [
      { slot: 'ttd.pengirim', label: 'Tanda tangan & stempel Pengirim', signature: true },
      { slot: 'ttd.penerima', label: 'Tanda tangan & stempel Penerima', signature: true },
    ];
  }
  return [
    ...CHECK_GROUPS.flatMap(([group, items]) => items.map((i) => ({ slot: `cek.${group}.${i.key}`, label: i.label }))),
    ...TAMPAK_ITEMS.map((t) => ({ slot: `tampak.${t.key}`, label: `Tampak ${t.label}` })),
    { slot: 'ttd.pemeriksa', label: 'Tanda tangan & stempel Pemeriksa', signature: true },
  ];
}

export const butuhFoto = (kondisi) => kondisi === 'rusak' || kondisi === 'tidak_ada';

/** Tempat foto yang wajib diisi untuk isian saat ini. */
export function requiredPhotoSlots(formKey, data) {
  return photoSlots(formKey).filter(({ slot }) => {
    const [kind, a, b] = slot.split('.');
    if (kind === 'item') return data?.items?.[a]?.hilang !== 'ya';
    if (kind === 'cek') return butuhFoto(data?.[a]?.[b]?.kondisi);
    return true;
  });
}

const filled = (value) => String(value ?? '').trim() !== '';

/**
 * Form publik: semua isian dan foto wajib. Dipakai client (tanda merah) dan server (penolakan).
 * Mengembalikan { 'jalur.isian': pesan }; objek kosong berarti lengkap.
 */
export function validatePublic(formKey, data, hasPhoto) {
  const errors = {};
  const need = (path, value, message = 'Wajib diisi') => {
    if (!filled(value)) errors[path] = message;
  };
  const choose = (path, value) => need(path, value, 'Pilih salah satu');
  const fields = (keys) => keys.forEach((key) => need(key, data[key]));
  const unit = data.units?.[0] ?? {};

  if (formKey === 'form1') {
    fields(['docDate', 'pengisi']);
    need('units.0.plat_no', unit.plat_no);
    for (const { key } of FORM1_ITEMS) {
      const item = data.items?.[key] ?? {};
      const path = `items.${key}`;
      choose(`${path}.adaDiList`, item.adaDiList);
      need(`${path}.keterangan`, item.keterangan);
      if (item.hilang === 'ya') continue;
      need(`${path}.tipe`, item.tipe);
      need(`${path}.nomorSeri`, item.nomorSeri);
      choose(`${path}.kondisi`, item.kondisi);
    }
    choose('kesimpulan', data.kesimpulan);
  }

  if (formKey === 'form2') {
    fields(['docDate', 'namaPengirim', 'namaPenerima', 'perusahaanAngkutan', 'namaPengemudi', 'noSim', 'noPolTruk', 'pendamping']);
    if (!data.units?.length) errors.units = 'Tambahkan minimal satu unit';
    (data.units ?? []).forEach((u, i) => {
      for (const key of ['plat_no', 'unit_type', 'unit_colour']) need(`units.${i}.${key}`, u[key]);
    });
  }

  if (formKey === 'form3') {
    fields(['docRef', 'docDate', 'lokasiAsal', 'lokasiTujuan', 'odometer', 'jumlahKunci']);
    need('units.0.plat_no', unit.plat_no);
    choose('units.0.unit_type', unit.unit_type);
    need('units.0.vin', unit.vin);
    for (const key of ['stnkAsli', 'unitMenyala', 'rodaBerputar', 'adaPerbaikan']) choose(key, data[key]);
    for (const [group, items] of CHECK_GROUPS) {
      for (const { key } of items) {
        const answer = data[group]?.[key] ?? {};
        choose(`${group}.${key}.kondisi`, answer.kondisi);
        if (butuhFoto(answer.kondisi)) need(`${group}.${key}.catatan`, answer.catatan);
      }
    }
    if (data.adaPerbaikan === 'ya') {
      if (!data.perbaikan?.length) errors.perbaikan = 'Tambahkan minimal satu baris perbaikan';
      (data.perbaikan ?? []).forEach((row, i) => {
        for (const key of ['tanggal', 'komponen', 'qty', 'tindakan', 'sumber', 'biaya', 'mekanik', 'paraf']) {
          need(`perbaikan.${i}.${key}`, row[key]);
        }
      });
    }
    for (const { key } of TAMPAK_ITEMS) {
      if (!data.tampak?.[key]?.kode?.length) errors[`tampak.${key}.kode`] = 'Pilih kondisi sisi ini';
    }
    for (const key of ['nama', 'jabatan', 'waktu']) need(`pemeriksa.${key}`, data.pemeriksa?.[key]);
  }

  for (const { slot } of requiredPhotoSlots(formKey, data)) {
    if (!hasPhoto(slot)) errors[`foto.${slot}`] = 'Foto wajib diunggah';
  }
  return errors;
}

/* ------------------------------------------------------- sparepart cost */

export const SPAREPART_HEADERS = ['KODE SPAREPART', 'KATEGORI', 'NAMA SPAREPART', 'HARGA SATUAN (Rp)'];

// Kata model pada nama sparepart; dipakai untuk mendahulukan part yang cocok dengan unit.
const MODEL_WORDS = ['MALEO', 'RIMAU', 'BLITZ V'];

/** Part untuk model unit ini di urutan atas, part khusus model lain di bawah. */
export function sortPartsForUnit(parts, unit) {
  const unitText = `${unit?.unit_brand ?? ''} ${unit?.unit_type ?? ''}`.toUpperCase();
  const rank = (part) => {
    const models = MODEL_WORDS.filter((word) => part.nama.toUpperCase().includes(word));
    if (!models.length) return 1;
    return models.some((word) => unitText.includes(word)) ? 0 : 2;
  };
  return [...parts].sort((a, b) => rank(a) - rank(b) || a.kategori.localeCompare(b.kategori) || a.nama.localeCompare(b.nama));
}

// Cetak Excel per dokumen dengan susunan mengikuti template Word.
import { readFile } from 'node:fs/promises';
import ExcelJS from 'exceljs';
import { FISIK_ITEMS, FORM1_ITEMS, KELISTRIKAN_ITEMS, PERUSAHAAN_PENERIMA, PERUSAHAAN_PENGIRIM } from '@fm/shared';
import { printData } from './data.js';
import { GridSheet } from './grid.js';
import { templatePath } from './word.js';
import { fit } from './wordPhotos.js';

const imageCache = new Map();
async function image(name) {
  if (!imageCache.has(name)) imageCache.set(name, await readFile(templatePath(`images/${name}.png`)));
  return imageCache.get(name);
}

/** Baris logo: Blitz di kiri, Charged di kanan, sesuai header dokumen Word. */
async function logos(grid, { left, right }) {
  const row = grid.next;
  grid.sheet.getRow(row).height = 73;
  // Sedikit digeser ke bawah agar tidak menutupi garis baris sebelum pergantian halaman.
  grid.image(await image('logo-blitz'), { row, x: left, offsetY: 4, width: 203, height: 89 });
  grid.image(await image('logo-charged'), { row, x: right, offsetY: 4, width: 127, height: 89 });
  grid.next += 1;
}

/** Foto unggahan diperkecil agar muat di kotak (piksel), rata tengah pada x..x+boxWidth (twip). */
function photo(grid, item, { row, x, boxWidth, boxHeight, offsetY = 4 }) {
  const size = fit(item, boxWidth, boxHeight);
  grid.image(item.data, {
    row,
    x: x + Math.round(((boxWidth - size.width) / 2) * 15),
    offsetY,
    width: Math.round(size.width),
    height: Math.round(size.height),
    extension: item.contentType === 'image/png' ? 'png' : 'jpeg',
  });
}

/** Lembar "Lampiran Foto": dua foto per baris, keterangan di bawahnya. */
async function photoSheet(workbook, d, font) {
  if (!d.lampiran.length) return;
  const grid = new GridSheet(workbook, 'Lampiran Foto', {
    font,
    tables: {
      photos: { x: 1110, widths: [4513, 4513] },
      text: { x: 1110, widths: [9026] },
      logo: { x: 0, widths: [3041, 4999, 1909] },
    },
  });
  await logos(grid, { left: 0, right: 8040 });
  grid.text('text', 'LAMPIRAN FOTO', { align: 'center', bold: true });
  grid.text('text', `No. Dokumen: ${d.docNo}`, { align: 'center' });
  grid.gap(8);
  for (let i = 0; i < d.lampiran.length; i += 2) {
    const pair = d.lampiran.slice(i, i + 2);
    const row = grid.row('photos', ['', ''], { height: 196, border: { top: 1, left: 1, right: 1 } });
    pair.forEach((item, column) => photo(grid, item.photo, { row, x: 1110 + column * 4513 + 156, boxWidth: 280, boxHeight: 250, offsetY: 6 }));
    grid.row('photos', [pair[0].caption, pair[1]?.caption ?? ''], { height: 30, size: 9, align: 'center', border: { left: 1, right: 1, bottom: 1 } });
    // Tiga baris foto per halaman.
    if ((i / 2) % 3 === 2 && i + 2 < d.lampiran.length) grid.pageBreak();
  }
}

/* ------------------------------------------------------------------ Form 1 */

async function form1(workbook, d) {
  const grid = new GridSheet(workbook, 'Form Kelengkapan', {
    tables: {
      main: { x: 605, widths: [504, 1368, 1384, 1352, 1629, 963, 1973, 864] },
      text: { x: 1110, widths: [9026] },
      info: { x: 1110, widths: [1500, 3900, 1000, 2626] },
      logo: { x: 0, widths: [3041, 4999, 1909] },
    },
  });
  await logos(grid, { left: 0, right: 8040 });
  grid.gap(6);
  grid.text('text', 'FORM KELENGKAPAN (BATERAI, CHARGER, BPKB DAN STNK)', { bold: true, height: 20 });
  grid.row('info', ['No. Dokumen', `: ${d.docNo}`, 'Tanggal', `: ${d.tanggal}`], { border: false, height: 16 });
  grid.row('info', ['No. Polisi', { text: `: ${d.noPolisi}`, span: 3 }], { border: false, height: 16 });
  grid.gap(6);

  grid.row(
    'main',
    ['No.', 'Jenis Aset', 'Tipe / Model', 'Nomor Seri / ID Aset', 'Ada di List Charged?', 'Kondisi Saat Diterima', { text: 'Keterangan', align: 'center' }, 'No. Foto'],
    { bold: true, height: 46 },
  );
  grid.row('main', [{ text: 'KELENGKAPAN', span: 8, bold: true, align: 'center', valign: 'top' }], { height: 24 });
  FORM1_ITEMS.forEach((item, i) => {
    const k = item.tpl;
    grid.row(
      'main',
      [String(i + 1), item.label, d[`${k}Tipe`], d[`${k}Seri`], `${d[`${k}Ya`]} Ya ${d[`${k}Tdk`]} Tdk`, d[`${k}Kondisi`], d[`${k}Ket`], d[`${k}Foto`]],
      { height: 31, valign: 'middle' },
    );
  });
  // Nomor "5" pada baris kesimpulan mengikuti template asli.
  grid.row(
    'main',
    [
      '5',
      'Kesimpulan Kondisi Unit (BAST)',
      { span: 6, text: `      ${d.kLayak}   Layak/Baik                         ${d.kPerbaikan} Perlu Perbaikan                            ${d.kRusak} Rusak` },
    ],
    { height: 50 },
  );

  grid.text('text', 'Catatan', { height: 20 });
  grid.gap(6);
  for (const line of [
    'A.   Kondisi Diterima  :',
    '',
    '        1.   Tanda SB            = Sangat Baik',
    '        2.   Tanda B              = Baik',
    '        3.   Tanda KB            = Kurang Baik',
    '',
    'B.   Dan apabila terdapat part/dokumen yang tidak ada /hilang dapat dijelaskan pada kolom “Keterangan”',
  ]) {
    if (line) grid.text('text', line);
    else grid.gap(12);
  }
}

/* ------------------------------------------------------------------ Form 2 */

async function form2(workbook, d) {
  const tables = {
    main: { x: 1110, widths: [3005, 5779] },
    text: { x: 1110, widths: [9026] },
    sign: { x: 1110, widths: [5760, 3266] },
    logo: { x: 0, widths: [3041, 4999, 1909] },
  };
  const grid = new GridSheet(workbook, 'Surat Jalan', { tables });
  const center = { align: 'center' };

  await logos(grid, { left: 0, right: 8040 });
  grid.gap(8);
  grid.text('text', 'SURAT JALAN', { ...center, bold: true, underline: true, size: 18, height: 28 });
  grid.text('text', 'Antara', { ...center, italic: true, size: 12, height: 20 });
  grid.text('text', PERUSAHAAN_PENGIRIM, { ...center, bold: true, size: 12, height: 20 });
  grid.text('text', 'Dengan', { ...center, italic: true, size: 12, height: 20 });
  grid.text('text', PERUSAHAAN_PENERIMA, { ...center, bold: true, size: 12, height: 20 });
  grid.gap(10);

  // Tebal/tidaknya isian mengikuti format sel pada template Word.
  const rows = [
    ['Tanggal Surat', { text: d.tanggal, bold: true }],
    ['No Dokumen/Surat Jalan', { text: d.docNo, bold: true }],
    ['Perusahaan Pengirim', { text: PERUSAHAAN_PENGIRIM, bold: true }],
    ['Nama', d.namaPengirim],
    ['Perusahaan Penerima', { text: PERUSAHAAN_PENERIMA, bold: true }],
    ['Nama', d.namaPenerima],
    ['Perusahaan Angkutan', d.perusahaanAngkutan],
    ['Nama Pengemudi', d.namaPengemudi],
    ['No. SIM', d.noSim],
    ['No. Pol Truk', d.noPolTruk],
    ['Pendamping dari BLITZ', d.pendamping],
  ];
  for (const row of rows) grid.row('main', row, { height: 26, valign: 'top' });

  grid.gap(24);
  grid.text('text', 'TANDA TANGAN PARA PIHAK', { ...center, bold: true, underline: true });
  grid.gap(8);
  grid.row('sign', [`${PERUSAHAAN_PENGIRIM},`, `${PERUSAHAAN_PENERIMA} ,`], { border: false, bold: true, height: 16 });
  grid.row('sign', ['Pengirim', 'Penerima'], { border: false, italic: true, height: 16 });
  const signRow = grid.next;
  grid.gap(70);
  for (const [item, x] of [[d.ttd.pengirim, 1110], [d.ttd.penerima, 1110 + 5760]]) {
    if (item) photo(grid, item, { row: signRow, x, boxWidth: 200, boxHeight: 88, offsetY: 2 });
  }
  grid.row('sign', [d.ttdPengirim, d.ttdPenerima], { border: false, bold: true, height: 18 });
  grid.gap(30);
  grid.text('text', 'Catatan :', { bold: true });
  grid.text('text', '     -     WAJIB STEMPEL PERUSAHAAN', { bold: true });

  if (!d.hasUnits) return;
  const attachment = new GridSheet(workbook, 'Lampiran Unit', {
    tables: {
      units: { x: 823, widths: [500, 1500, 1800, 900, 1900, 1500, 1500] },
      text: { x: 1110, widths: [9026] },
      logo: { x: 0, widths: [3041, 4999, 1909] },
    },
  });
  await logos(attachment, { left: 0, right: 8040 });
  attachment.text('text', 'LAMPIRAN - DAFTAR UNIT', { ...center, bold: true });
  attachment.text('text', `No Dokumen/Surat Jalan: ${d.docNo}`, center);
  attachment.gap(8);
  attachment.row('units', ['No.', 'Nomor Polisi', 'Brand / Tipe', 'Warna', 'No. Rangka (VIN)', 'No. Motor', 'Keterangan'], { bold: true, size: 9 });
  attachment.sheet.pageSetup.printTitlesRow = `${attachment.next - 1}:${attachment.next - 1}`;
  for (const u of d.units) {
    attachment.row('units', [String(u.no), u.noPolisi, u.brandTipe, u.warna, u.vin, u.noMotor, u.keterangan], { size: 9 });
  }
  attachment.gap(6);
  attachment.text('text', `Total: ${d.jumlahUnit} unit`, { bold: true, size: 9 });
}

/* ------------------------------------------------------------------ Form 3 */

async function form3(workbook, d) {
  const tables = {
    main: { x: 72, widths: [10037] },
    info: { x: 72, widths: [3744, 6293] },
    check: { x: 72, widths: [605, 3816, 893, 893, 1094, 2736] },
    repair: { x: 72, widths: [1134, 1985, 1557, 1703, 1276, 1559, 823] },
    sign: { x: 72, widths: [2664, 2088, 1656, 1613, 2016] },
    views: { x: 72, widths: [2024, 2030, 2494, 3489] },
    bottom: { x: 72, widths: [2405, 1003, 6629] },
    logo: { x: 0, widths: [3041, 5108, 1909] },
  };
  const grid = new GridSheet(workbook, 'Pemeriksaan', { tables, font: 'Cambria' });
  const header = () => logos(grid, { left: 0, right: 8149 });
  const center = { align: 'center' };

  // Halaman 1: identitas dokumen dan unit
  await header();
  grid.gap(6);
  grid.row('main', [{ text: 'FORMULIR TERPADU PEMERIKSAAN, PENGIRIMAN, DAN SERAH TERIMA ASET\n(UNIT KENDARAAN)', ...center, bold: true, valign: 'top' }], { height: 46 });
  grid.gap(18);
  for (const row of [
    ['No. Dokumen / Surat Jalan', d.docRef],
    ['No. Register Pemeriksaan', d.docNo],
    ['Tanggal & Jam Pemeriksaan / Berangkat', d.waktu],
    ['Lokasi Asal (Fasilitas Blitz)', d.lokasiAsal],
    ['Lokasi Tujuan (Fasilitas Charged)', d.lokasiTujuan],
  ]) grid.row('info', row, { height: 32 });
  grid.gap(18);
  for (const row of [
    ['Tipe / Model Unit', `${d.tMaleo} Maleo          ${d.tRimau} Rimau${d.tipeLain}`],
    ['Nomor Rangka (Sesuai Stempel Rangka)', d.vin],
    ['Nomor Polisi', d.noPolisi],
    ['Odometer (km)', d.odometer],
    ['Kelengkapan STNK Asli', `${d.stnkAda} Ada          ${d.stnkTidak} Tidak Ada`],
    ['Jumlah Kunci', `${d.jumlahKunci} buah`],
    ['Status Kelistrikan & Penggerak', `Unit Menyala:   ${d.nyalaYa} Ya   ${d.nyalaTidak} Tidak`],
    ['Roda Berputar saat Digas:', `  ${d.rodaYa} Ya   ${d.rodaTidak} Tidak`],
  ]) grid.row('info', row, { height: 30 });
  grid.pageBreak();

  // Halaman 2 dan 3: daftar pemeriksaan
  const checklist = (title, items, prefix) => {
    grid.row('check', ['No.', 'Komponen Kendaraan', 'Baik', 'Rusak', 'Tidak Ada', 'Catatan / No. Foto'], { height: 30, valign: 'middle' });
    grid.row('check', [{ text: title, span: 6, bold: true, ...center, valign: 'top' }], { height: 22 });
    items.forEach((item, i) => {
      const key = `${prefix}${String(i + 1).padStart(2, '0')}`;
      // Koma setelah "Lampu Depan" mengikuti template asli.
      const label = item.key === 'lampuDepan' ? 'Lampu Depan,' : item.label;
      grid.row('check', [String(i + 1), label, d[`${key}b`], d[`${key}r`], d[`${key}t`], d[`${key}c`]], { height: 25 });
    });
  };
  await header();
  checklist('FISIK', FISIK_ITEMS, 'f');
  grid.pageBreak();
  await header();
  checklist('KELISTRIKAN', KELISTRIKAN_ITEMS, 'k');
  grid.gap(18);
  grid.row('repair', ['Tanggal', 'Komponen', 'Tindakan\n(Ganti/Perbaiki)', 'Sumber Suku Cadang', 'Biaya (Rp)', 'Mekanik', 'Paraf'], { height: 46 });
  for (const r of d.perbaikan) {
    grid.row('repair', [r.tanggal, r.komponen, r.tindakan, r.sumber, r.biaya, r.mekanik, r.paraf], { height: 26, size: 10 });
  }
  grid.pageBreak();

  // Halaman 4: tanda tangan, gambar unit, keterangan kondisi
  await header();
  grid.row('sign', ['Peran / Pihak', 'Nama Lengkap', 'Jabatan', 'Tanggal & Jam (WIB)', 'Tanda Tangan & Stempel'], { height: 34 });
  const inspector = d.ttd.pemeriksa;
  const signRow = grid.row('sign', ['Pemeriksa / Perwakilan\n(PT Blitz Electric Mobility)', d.periksaNama, d.periksaJabatan, d.periksaWaktu, ''], { height: inspector ? 84 : 48, valign: 'top' });
  // Diberi jarak dari tepi sel agar garis tabel tidak tertutup.
  if (inspector) photo(grid, inspector, { row: signRow, x: 72 + 2664 + 2088 + 1656 + 1613 + 120, boxWidth: 112, boxHeight: 102 });
  grid.gap(20);

  const viewRow = grid.next;
  grid.row('views', ['', '', '', ''], { height: 118, border: { top: 1, left: 1, right: 1 } });
  grid.row('views', [`Depan${d.vDepan}`, `Belakang${d.vBelakang}`, `Kanan${d.vKanan}`, `Kiri${d.vKiri}`], { bold: true, ...center, height: 18, border: { left: 1, right: 1, bottom: 1 } });
  grid.image(await image('unit-depan'), { row: viewRow, x: 190, offsetY: 6, width: 104, height: 137 });
  grid.image(await image('unit-belakang'), { row: viewRow, x: 2240, offsetY: 6, width: 99, height: 146 });
  grid.image(await image('unit-kanan'), { row: viewRow, x: 4190, offsetY: 30, width: 151, height: 101 });
  grid.image(await image('unit-kiri'), { row: viewRow, x: 7000, offsetY: 36, width: 164, height: 85 });
  grid.gap(14);

  const bottomRow = grid.next;
  grid.put(bottomRow, 3480, 10109, { border: { top: 1, left: 1, right: 1 } });
  grid.put(bottomRow + 1, 3480, 10109, { text: `Atas${d.vAtas}`, bold: true, ...center, border: { left: 1, right: 1, bottom: 1 } });
  grid.put(
    bottomRow,
    72,
    2477,
    { text: 'Keterangan Kondisi\n\n      a.  Baret\n      b.  Retak\n      c.  Penyok\n      d.  Pecah\n      e.  Hilang', valign: 'top' },
    2,
  );
  grid.sheet.getRow(bottomRow).height = 150;
  grid.sheet.getRow(bottomRow + 1).height = d.vAtas ? 34 : 18;
  grid.next += 2;
  grid.image(await image('unit-atas'), { row: bottomRow, x: 4700, offsetY: 16, width: 330, height: 166 });
}

const renderers = { form1, form2, form3 };

export async function renderExcel(formKey, doc, photos = []) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'FM App';
  const data = printData(formKey, doc, photos);
  await renderers[formKey](workbook, data);
  await photoSheet(workbook, data, formKey === 'form3' ? 'Cambria' : 'Calibri');
  return workbook;
}

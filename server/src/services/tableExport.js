// Export tabel (per form dan gabungan) ke Excel dan Word.
import {
  Document,
  HeadingLevel,
  Packer,
  PageOrientation,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import ExcelJS from 'exceljs';
import {
  ADA_TIDAK,
  FISIK_ITEMS,
  FORM1_ITEMS,
  FORMS,
  KELISTRIKAN_ITEMS,
  YA_TIDAK,
  formatTanggal,
  formatTanggalJam,
  labelOf,
} from '@fm/shared';

const col = (header, value, width = 18) => ({ header, value, width });

const unitValues = (doc, field) =>
  [...new Set((doc.units ?? []).map((u) => u[field]).filter(Boolean))].join(', ');
const unitCol = (header, field, width) => col(header, (d) => unitValues(d, field), width);

const statusText = (formKey, value) => labelOf(FORMS[formKey].statusOptions, value, 'Belum diisi');

const LEADING = [
  col('No.', (d, i) => i + 1, 6),
  col('No. Dokumen', (d) => d.serialNo, 20),
  col('Tanggal', (d) => formatTanggal(d.effectiveDate), 13),
  unitCol('Nomor Polisi', 'plat_no', 18),
  unitCol('Brand', 'unit_brand', 14),
  unitCol('Tipe', 'unit_type', 14),
  unitCol('Warna', 'unit_colour', 12),
  unitCol('No. Rangka (VIN)', 'vin', 22),
  unitCol('No. Motor', 'no_motor', 18),
  unitCol('Nama Rider', 'rider_name', 20),
  unitCol('Area', 'area', 16),
  unitCol('Status Unit', 'status', 16),
];

const TRAILING = [
  col('Dibuat Oleh', (d) => d.createdBy, 12),
  col('Dibuat Pada', (d) => formatTanggalJam(d.createdAt), 18),
];

const damaged = (doc, kondisi) =>
  [
    ...FISIK_ITEMS.map((i) => [i, doc.fisik?.[i.key]]),
    ...KELISTRIKAN_ITEMS.map((i) => [i, doc.kelistrikan?.[i.key]]),
  ]
    .filter(([, answer]) => answer?.kondisi === kondisi)
    .map(([item, answer]) => (answer.catatan ? `${item.label} (${answer.catatan})` : item.label))
    .join('; ');

const FORM_COLUMNS = {
  form1: [
    col('Kesimpulan Kondisi', (d) => statusText('form1', d.kesimpulan), 20),
    ...FORM1_ITEMS.flatMap(({ key, label }) => [
      col(`${label} - Tipe`, (d) => d.items?.[key]?.tipe),
      col(`${label} - No. Seri`, (d) => d.items?.[key]?.nomorSeri),
      col(`${label} - Ada di List`, (d) => labelOf(YA_TIDAK, d.items?.[key]?.adaDiList), 14),
      col(`${label} - Kondisi`, (d) => d.items?.[key]?.kondisi, 12),
      col(`${label} - Keterangan`, (d) => d.items?.[key]?.keterangan, 24),
    ]),
  ],
  form2: [
    col('Status Pengiriman', (d) => statusText('form2', d.statusDokumen), 18),
    col('Jumlah Unit', (d) => d.units?.length ?? 0, 12),
    col('Nama Pengirim', (d) => d.namaPengirim, 20),
    col('Nama Penerima', (d) => d.namaPenerima, 20),
    col('Perusahaan Angkutan', (d) => d.perusahaanAngkutan, 22),
    col('Nama Pengemudi', (d) => d.namaPengemudi, 20),
    col('No. SIM', (d) => d.noSim),
    col('No. Pol Truk', (d) => d.noPolTruk, 14),
    col('Pendamping BLITZ', (d) => d.pendamping, 20),
  ],
  form3: [
    col('Hasil Pemeriksaan', (d) => statusText('form3', d.hasil), 18),
    col('No. Dokumen / Surat Jalan', (d) => d.docRef, 24),
    col('Waktu Pemeriksaan', (d) => formatTanggalJam(d.docDate), 18),
    col('Lokasi Asal', (d) => d.lokasiAsal, 28),
    col('Lokasi Tujuan', (d) => d.lokasiTujuan, 40),
    col('Odometer (km)', (d) => d.odometer, 14),
    col('STNK Asli', (d) => labelOf(ADA_TIDAK, d.stnkAsli), 12),
    col('Jumlah Kunci', (d) => d.jumlahKunci, 12),
    col('Unit Menyala', (d) => labelOf(YA_TIDAK, d.unitMenyala), 12),
    col('Roda Berputar', (d) => labelOf(YA_TIDAK, d.rodaBerputar), 12),
    col('Komponen Rusak', (d) => damaged(d, 'rusak'), 40),
    col('Komponen Tidak Ada', (d) => damaged(d, 'tidak_ada'), 40),
    col('Total Biaya Perbaikan (Rp)', (d) => d.totalBiaya ?? 0, 22),
    col('Pemeriksa', (d) => d.pemeriksa?.nama, 20),
  ],
};

export const formColumns = (formKey) => [...LEADING, ...FORM_COLUMNS[formKey], ...TRAILING];

/** Kolom tabel gabungan (dashboard). */
export const COMBINED_COLUMNS = [
  col('No.', (d, i) => i + 1, 6),
  col('Jenis Form', (d) => FORMS[d.form].menu, 26),
  col('No. Dokumen', (d) => d.serialNo, 20),
  col('Tanggal', (d) => formatTanggal(d.effectiveDate), 13),
  unitCol('Nomor Polisi', 'plat_no', 20),
  unitCol('Brand', 'unit_brand', 14),
  unitCol('Area', 'area', 16),
  unitCol('Status Unit', 'status', 16),
  col('Status Dokumen', (d) => statusText(d.form, d.docStatus), 20),
  col('Dibuat Oleh', (d) => d.createdBy, 12),
];

export function excelTable({ title, columns, rows, info = [] }) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'FM App';
  const sheet = workbook.addWorksheet(title.slice(0, 31).replace(/[\\/?*[\]:]/g, '-'), {
    views: [{ state: 'frozen', ySplit: 1 }],
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: '1:1' },
  });
  sheet.columns = columns.map((c) => ({ header: c.header, width: c.width }));
  rows.forEach((row, i) => sheet.addRow(columns.map((c) => c.value(row, i) ?? '')));

  const thin = { style: 'thin', color: { argb: 'FFBFBFBF' } };
  sheet.eachRow((row, number) => {
    row.eachCell({ includeEmpty: true }, (cell) => {
      cell.border = { top: thin, left: thin, bottom: thin, right: thin };
      cell.alignment = { vertical: 'top', wrapText: true };
      if (number === 1) {
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E78' } };
      }
    });
  });
  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columns.length } };

  const about = workbook.addWorksheet('Info');
  about.columns = [{ width: 22 }, { width: 60 }];
  about.addRows([['Laporan', title], ['Diekspor pada', formatTanggalJam(new Date())], ['Jumlah data', rows.length], ...info]);
  return workbook;
}

export async function wordTable({ title, columns, rows, info = [] }) {
  // Lebar A4 landscape dikurangi margin 0,5 inci = 15398 twip.
  const pageWidth = 15398;
  const totalWeight = columns.reduce((sum, c) => sum + c.width, 0);
  const widths = columns.map((c) => Math.floor((c.width / totalWeight) * pageWidth));

  const cell = (text, width, header = false) =>
    new TableCell({
      width: { size: width, type: WidthType.DXA },
      margins: { top: 40, bottom: 40, left: 70, right: 70 },
      shading: header ? { type: ShadingType.CLEAR, fill: '1F4E78', color: 'auto' } : undefined,
      children: [new Paragraph({ children: [new TextRun({ text: String(text ?? ''), size: 16, bold: header, color: header ? 'FFFFFF' : '000000' })] })],
    });

  const table = new Table({
    width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA },
    columnWidths: widths,
    rows: [
      new TableRow({ tableHeader: true, children: columns.map((c, i) => cell(c.header, widths[i], true)) }),
      ...rows.map((row, r) => new TableRow({ cantSplit: true, children: columns.map((c, i) => cell(c.value(row, r), widths[i])) })),
    ],
  });

  const summary = [['Diekspor pada', formatTanggalJam(new Date())], ['Jumlah data', rows.length], ...info];
  const document = new Document({
    styles: {
      default: {
        document: { run: { font: 'Calibri', size: 20 } },
        heading1: { run: { font: 'Calibri', size: 30, bold: true }, paragraph: { spacing: { before: 0, after: 120 }, keepNext: true } },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838, orientation: PageOrientation.LANDSCAPE },
            margin: { top: 720, bottom: 720, left: 720, right: 720 },
          },
        },
        children: [
          new Paragraph({ heading: HeadingLevel.HEADING_1, text: title }),
          ...summary.map(([label, value]) => new Paragraph({ text: `${label}: ${value}` })),
          new Paragraph({ text: '' }),
          table,
        ],
      },
    ],
  });
  return Packer.toBuffer(document);
}

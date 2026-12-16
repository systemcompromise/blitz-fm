import ExcelJS from 'exceljs';
import { IMPORT_COLUMNS } from '@fm/shared';

const TEXT_TYPES = new Set(['plat', 'id', 'code']);

export async function buildImportTemplate() {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Data Unit', { views: [{ state: 'frozen', ySplit: 1 }] });

  sheet.columns = IMPORT_COLUMNS.map((column) => ({
    header: column.header,
    key: column.field,
    width: Math.max(14, column.header.length + 4),
    // Format teks supaya IMEI/NIK/telepon tidak berubah jadi 3.58E+15.
    style: TEXT_TYPES.has(column.type) ? { numFmt: '@' } : {},
  }));

  sheet.getRow(1).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E78' } };
    cell.alignment = { vertical: 'middle' };
  });

  const help = workbook.addWorksheet('Petunjuk');
  help.columns = [{ width: 28 }, { width: 90 }];
  help.addRows([
    ['Aturan', 'Keterangan'],
    ['PLAT NO', 'Kunci unik. Jika sudah ada di database, data unit diperbarui. Baris tanpa PLAT NO dilewati.'],
    ['Kolom lain', 'Semua opsional. Sel kosong tidak menghapus data lama kecuali opsi "timpa dengan kosong" dicentang.'],
    ['IMEI, NIK, SIM, NO TELEPON', 'Biarkan berformat Teks. Ketik atau tempel sebagai teks agar tidak menjadi format ilmiah.'],
    ['NO TELEPON ganda', 'Pisahkan dengan "/", disimpan apa adanya.'],
    ['Tanggal', 'Hari/Bulan/Tahun. Contoh: 07/03/24, 12/9/2026, 28-May-2026, atau tanggal Excel.'],
    ['LAST LOCATION', 'Koordinat "lat, lng", contoh: -6.200000, 106.816666'],
  ]);
  help.getRow(1).font = { bold: true };
  help.eachRow((row) => {
    row.alignment = { vertical: 'top', wrapText: true };
  });

  return workbook;
}

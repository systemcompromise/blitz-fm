export const MIME = {
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

export function sendFile(res, filename, type, buffer) {
  const safe = filename.replace(/[^\w.-]+/g, '-');
  res.setHeader('Content-Type', MIME[type]);
  res.setHeader('Content-Disposition', `attachment; filename="${safe}"`);
  res.setHeader('Cache-Control', 'no-store');
  res.end(Buffer.from(buffer));
}

export async function sendWorkbook(res, filename, workbook) {
  sendFile(res, filename, 'xlsx', await workbook.xlsx.writeBuffer());
}

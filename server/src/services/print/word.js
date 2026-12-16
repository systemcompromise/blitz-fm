// Cetak Word: isi placeholder pada template asli (logo, tabel, tanda tangan tetap utuh),
// lalu tempel foto tanda tangan dan halaman lampiran foto.
import { readFile } from 'node:fs/promises';
import Docxtemplater from 'docxtemplater';
import PizZip from 'pizzip';
import { printData } from './data.js';
import { WordPhotos } from './wordPhotos.js';

export const templatePath = (file) => new URL(`../../../templates/${file}`, import.meta.url);

export async function renderWord(formKey, doc, photos = []) {
  // Dibaca setiap kali agar perubahan template langsung berlaku tanpa restart.
  const content = await readFile(templatePath(`${formKey}.docx`));
  const zip = new PizZip(content);
  const data = printData(formKey, doc, photos);
  const media = new WordPhotos(zip);
  data.ttdFoto = media.signatures(formKey, data.ttd);

  const renderer = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
    nullGetter: () => '',
  });
  renderer.render(data);

  // Lampiran ditambahkan setelah render supaya teks keterangan tidak dibaca sebagai placeholder.
  media.appendix(data.lampiran, data.docNo ?? doc.serialNo);
  return renderer.getZip().generate({ type: 'nodebuffer', compression: 'DEFLATE' });
}

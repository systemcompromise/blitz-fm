// Menaruh foto ke dalam file Word: di kolom tanda tangan dan di halaman lampiran.

const EMU_PER_INCH = 914400;
const EXTENSIONS = { 'image/jpeg': 'jpeg', 'image/png': 'png' };
const NS_A = 'http://schemas.openxmlformats.org/drawingml/2006/main';
const NS_PIC = 'http://schemas.openxmlformats.org/drawingml/2006/picture';
const IMAGE_REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image';

export const escapeXml = (value) =>
  String(value ?? '').replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]);

/** Skala gambar agar pas di dalam kotak (inci) tanpa mengubah perbandingan. */
export function fit(photo, maxWidth, maxHeight) {
  const scale = Math.min(maxWidth / photo.width, maxHeight / photo.height);
  return { width: photo.width * scale, height: photo.height * scale };
}

export class WordPhotos {
  constructor(zip) {
    this.zip = zip;
    this.count = 0;
  }

  /** Simpan gambar ke dalam paket .docx dan kembalikan id relasinya. */
  add(photo) {
    this.count += 1;
    const extension = EXTENSIONS[photo.contentType];
    const file = `media/foto${this.count}.${extension}`;
    const id = `rIdFoto${this.count}`;
    this.zip.file(`word/${file}`, photo.data);

    const rels = 'word/_rels/document.xml.rels';
    this.zip.file(
      rels,
      this.zip.file(rels).asText().replace('</Relationships>', `<Relationship Id="${id}" Type="${IMAGE_REL}" Target="${file}"/></Relationships>`),
    );
    const types = '[Content_Types].xml';
    const xml = this.zip.file(types).asText();
    if (!xml.includes(`Extension="${extension}"`)) {
      this.zip.file(types, xml.replace('</Types>', `<Default Extension="${extension}" ContentType="${photo.contentType}"/></Types>`));
    }
    return id;
  }

  /** Run berisi satu gambar sebaris (inline). Ukuran dalam inci. */
  run(photo, maxWidth, maxHeight) {
    const rel = this.add(photo);
    const size = fit(photo, maxWidth, maxHeight);
    const cx = Math.round(size.width * EMU_PER_INCH);
    const cy = Math.round(size.height * EMU_PER_INCH);
    const id = 2000000000 + this.count; // di atas id gambar bawaan template
    return (
      `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/>` +
      `<wp:docPr id="${id}" name="Foto ${this.count}"/>` +
      `<wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="${NS_A}" noChangeAspect="1"/></wp:cNvGraphicFramePr>` +
      `<a:graphic xmlns:a="${NS_A}"><a:graphicData uri="${NS_PIC}"><pic:pic xmlns:pic="${NS_PIC}">` +
      `<pic:nvPicPr><pic:cNvPr id="${id}" name="Foto ${this.count}"/><pic:cNvPicPr/></pic:nvPicPr>` +
      `<pic:blipFill><a:blip r:embed="${rel}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
      `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>` +
      `</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`
    );
  }

  /** Paragraf pengganti {@ttdFoto}. Tanpa foto tetap berupa baris kosong seperti template. */
  signatures(formKey, ttd = {}) {
    if (formKey === 'form2') {
      // Tingginya setara tiga baris kosong pada template, agar "Catatan" tidak terdorong ke halaman 2.
      if (!ttd.pengirim && !ttd.penerima) return '<w:p/><w:p/><w:p/>';
      const left = ttd.pengirim ? this.run(ttd.pengirim, 2.2, 0.85) : '';
      const right = ttd.penerima ? this.run(ttd.penerima, 2.2, 0.85) : '';
      const layout = '<w:tabs><w:tab w:val="left" w:pos="5760"/></w:tabs><w:spacing w:after="80" w:line="240" w:lineRule="auto"/>';
      return `<w:p><w:pPr>${layout}</w:pPr>${left}<w:r><w:tab/></w:r>${right}</w:p>`;
    }
    if (formKey === 'form3' && ttd.pemeriksa) {
      return `<w:p><w:pPr><w:jc w:val="center"/></w:pPr>${this.run(ttd.pemeriksa, 1.25, 1.1)}</w:p>`;
    }
    return '<w:p/>';
  }

  /** Tambahkan halaman "Lampiran Foto" (2 kolom) di akhir dokumen. */
  appendix(items, docNo) {
    if (!items.length) return;
    const path = 'word/document.xml';
    const xml = this.zip.file(path).asText();
    const sectionStart = xml.lastIndexOf('<w:sectPr');

    const page = /<w:pgSz w:w="(\d+)"/.exec(xml.slice(sectionStart))?.[1] ?? 11906;
    const margins = /<w:pgMar [^>]*w:right="(\d+)"[^>]*w:left="(\d+)"/.exec(xml.slice(sectionStart));
    const textWidth = Number(page) - (margins ? Number(margins[1]) + Number(margins[2]) : 2880);
    const column = Math.floor(textWidth / 2);
    const imageWidth = (column - 260) / 1440;

    const paragraph = (text, { bold = false, size = 22, before = 0, after = 0, extra = '' } = {}) =>
      `<w:p><w:pPr>${extra}<w:spacing w:before="${before}" w:after="${after}"/><w:jc w:val="center"/></w:pPr>` +
      `<w:r><w:rPr>${bold ? '<w:b/>' : ''}<w:sz w:val="${size}"/></w:rPr><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r></w:p>`;

    const cell = (item) =>
      `<w:tc><w:tcPr><w:tcW w:w="${column}" w:type="dxa"/></w:tcPr>` +
      (item
        ? `<w:p><w:pPr><w:spacing w:before="80" w:after="40"/><w:jc w:val="center"/></w:pPr>${this.run(item.photo, imageWidth, 2.6)}</w:p>` +
          paragraph(item.caption, { size: 18, after: 80 })
        : '<w:p/>') +
      '</w:tc>';

    let rows = '';
    for (let i = 0; i < items.length; i += 2) {
      rows += `<w:tr><w:trPr><w:cantSplit/></w:trPr>${cell(items[i])}${cell(items[i + 1])}</w:tr>`;
    }
    const border = (side) => `<w:${side} w:val="single" w:sz="4" w:space="0" w:color="000000"/>`;
    const table =
      `<w:tbl><w:tblPr><w:tblW w:w="${column * 2}" w:type="dxa"/><w:jc w:val="center"/>` +
      `<w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(border).join('')}</w:tblBorders>` +
      `<w:tblLayout w:type="fixed"/></w:tblPr>` +
      `<w:tblGrid><w:gridCol w:w="${column}"/><w:gridCol w:w="${column}"/></w:tblGrid>${rows}</w:tbl>`;

    const content =
      paragraph('LAMPIRAN FOTO', { bold: true, extra: '<w:pageBreakBefore/>' }) +
      paragraph(`No. Dokumen: ${docNo}`, { size: 20, after: 120 }) +
      table +
      // Word mewajibkan satu paragraf setelah tabel terakhir.
      '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr></w:p>';

    this.zip.file(path, xml.slice(0, sectionStart) + content + xml.slice(sectionStart));
  }
}

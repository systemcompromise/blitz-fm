// Penyusun lembar Excel yang meniru tata letak Word.
// Semua posisi memakai satuan "twip" seperti di template: tiap tabel punya posisi kiri (x)
// dan lebar kolom; gabungan seluruh batasnya menjadi kolom Excel.

const TWIPS_PER_PX = 15;
const EMU_PER_PX = 9525;
const PX_PER_CHAR = 7; // lebar digit Calibri 11 = satuan lebar kolom Excel
const SNAP = 60;

const THIN = { style: 'thin', color: { argb: 'FF000000' } };

function estimateLines(text, widthPx, size, bold) {
  const charPx = size * (96 / 72) * (bold ? 0.55 : 0.49);
  const perLine = Math.max(1, Math.floor((widthPx - 8) / charPx));
  return String(text ?? '')
    .split('\n')
    .reduce((sum, part) => sum + Math.max(1, Math.ceil(part.length / perLine)), 0);
}

export class GridSheet {
  constructor(workbook, name, { tables, font = 'Calibri', size = 11 }) {
    this.workbook = workbook;
    this.tables = tables;
    this.font = font;
    this.size = size;
    this.next = 1;
    this.imageIds = new Map();

    const points = [0];
    for (const { x, widths } of Object.values(tables)) {
      let position = x;
      points.push(position);
      for (const width of widths) points.push((position += width));
    }
    this.bounds = points.sort((a, b) => a - b).reduce((list, p) => {
      if (!list.length || p - list.at(-1) > SNAP) list.push(p);
      return list;
    }, []);

    this.sheet = workbook.addWorksheet(name, {
      views: [{ showGridLines: false }],
      pageSetup: {
        paperSize: 9,
        orientation: 'portrait',
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 0,
        horizontalCentered: true,
        margins: { left: 0.35, right: 0.35, top: 0.3, bottom: 0.4, header: 0.1, footer: 0.1 },
      },
    });
    this.bounds.slice(1).forEach((bound, i) => {
      this.sheet.getColumn(i + 1).width = (bound - this.bounds[i]) / TWIPS_PER_PX / PX_PER_CHAR;
    });
  }

  boundIndex(x) {
    let best = 0;
    this.bounds.forEach((b, i) => {
      if (Math.abs(b - x) < Math.abs(this.bounds[best] - x)) best = i;
    });
    return best;
  }

  /** Isi satu sel (gabungan) pada baris `row` dari posisi x1 sampai x2. */
  put(row, x1, x2, spec, rowSpan = 1) {
    const first = this.boundIndex(x1) + 1;
    const last = Math.max(this.boundIndex(x2), first);
    const bottom = row + rowSpan - 1;
    if (last > first || bottom > row) this.sheet.mergeCells(row, first, bottom, last);

    const border = spec.border ?? true;
    const sides = border === true ? { top: 1, left: 1, bottom: 1, right: 1 } : border || {};
    const style = {
      border: Object.fromEntries(
        ['top', 'left', 'bottom', 'right'].filter((side) => sides[side]).map((side) => [side, THIN]),
      ),
      font: {
        name: this.font,
        size: spec.size ?? this.size,
        bold: Boolean(spec.bold),
        italic: Boolean(spec.italic),
        underline: Boolean(spec.underline),
      },
      alignment: {
        horizontal: spec.align ?? 'left',
        vertical: spec.valign ?? 'middle',
        wrapText: true,
        indent: spec.indent ?? 0,
      },
    };
    for (let r = row; r <= bottom; r += 1) {
      for (let column = first; column <= last; column += 1) {
        Object.assign(this.sheet.getCell(r, column), style);
      }
    }
    const value = spec.text ?? '';
    if (value !== '') this.sheet.getCell(row, first).value = value;
  }

  lines(x1, x2, spec) {
    return estimateLines(spec.text, (x2 - x1) / TWIPS_PER_PX, spec.size ?? this.size, spec.bold);
  }

  /** Baris tabel: `cells` mengisi kolom logis berurutan; `span` untuk menggabung. */
  row(tableName, cells, { height = 20, border, ...shared } = {}) {
    const { x, widths } = this.tables[tableName];
    const rowNumber = this.next;
    let position = x;
    let column = 0;
    let tallest = height;
    for (const raw of cells) {
      const cell = { ...shared, ...(typeof raw === 'object' && raw !== null ? raw : { text: raw }) };
      if (border !== undefined && cell.border === undefined) cell.border = border;
      const span = cell.span ?? 1;
      const width = widths.slice(column, column + span).reduce((a, b) => a + b, 0);
      this.put(rowNumber, position, position + width, cell);
      const size = cell.size ?? this.size;
      tallest = Math.max(tallest, this.lines(position, position + width, cell) * size * 1.25 + 6);
      position += width;
      column += span;
    }
    this.sheet.getRow(rowNumber).height = tallest;
    this.next += 1;
    return rowNumber;
  }

  /** Paragraf tanpa garis selebar "tabel" tertentu. */
  text(tableName, text, spec = {}) {
    const { widths } = this.tables[tableName];
    return this.row(tableName, [{ text, span: widths.length }], { height: 16, border: false, ...spec });
  }

  gap(height = 10) {
    this.sheet.getRow(this.next).height = height;
    this.next += 1;
  }

  /** Gambar berukuran piksel pada posisi x (twip) di baris `row`. */
  image(buffer, { row, x, width, height, offsetY = 0, extension = 'png' }) {
    let id = this.imageIds.get(buffer);
    if (id === undefined) {
      id = this.workbook.addImage({ buffer, extension });
      this.imageIds.set(buffer, id);
    }
    let column = 0;
    while (column < this.bounds.length - 2 && this.bounds[column + 1] <= x) column += 1;
    this.sheet.addImage(id, {
      tl: {
        nativeCol: column,
        nativeColOff: Math.round(((x - this.bounds[column]) / TWIPS_PER_PX) * EMU_PER_PX),
        nativeRow: row - 1,
        nativeRowOff: Math.round(offsetY * EMU_PER_PX),
      },
      ext: { width, height },
      editAs: 'oneCell',
    });
  }

  pageBreak() {
    this.sheet.getRow(this.next - 1).addPageBreak();
  }
}

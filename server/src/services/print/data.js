// Data siap cetak per form. Word dan Excel memakai objek yang sama,
// dengan nama field sama seperti placeholder di server/templates/*.docx.
import {
  FISIK_ITEMS,
  FORM1_ITEMS,
  KELISTRIKAN_ITEMS,
  KONDISI_KOMPONEN,
  TAMPAK_ITEMS,
  formatRupiah,
  formatTanggal,
  formatTanggalJam,
  labelOf,
  photoSlots,
} from '@fm/shared';

const box = (checked) => (checked ? '☒' : '☐');
const BLANK_SIGN_SENDER = '(……………………………..)';
const BLANK_SIGN_RECEIVER = '(……………………………………)';
const MIN_REPAIR_ROWS = 3;

/** Foto diberi nomor sesuai urutan di dokumen; tanda tangan & stempel dipisah. */
function arrangePhotos(formKey, photos) {
  const bySlot = new Map(photos.map((p) => [p.slot, p]));
  const numbered = [];
  const signatures = {};
  for (const { slot, label, signature } of photoSlots(formKey)) {
    const photo = bySlot.get(slot);
    if (!photo) continue;
    if (signature) signatures[slot.split('.')[1]] = photo;
    else numbered.push({ slot, label, photo, no: numbered.length + 1 });
  }
  const numberOf = (slot) => numbered.find((n) => n.slot === slot)?.no;
  return { numbered, signatures, numberOf };
}

/** Isi halaman lampiran: satu keterangan per foto. */
const attachments = (arranged, detail = () => '') =>
  arranged.numbered.map((n) => ({
    ...n,
    caption: [`Foto ${n.no}: ${n.label}`, detail(n.slot)].filter(Boolean).join(' - '),
  }));

function form1(doc, photos) {
  const data = {
    docNo: doc.serialNo,
    tanggal: formatTanggal(doc.docDate),
    noPolisi: doc.units?.[0]?.plat_no ?? '',
    kLayak: box(doc.kesimpulan === 'layak'),
    kPerbaikan: box(doc.kesimpulan === 'perbaikan'),
    kRusak: box(doc.kesimpulan === 'rusak'),
  };
  for (const { key, tpl } of FORM1_ITEMS) {
    const item = doc.items?.[key] ?? {};
    const photoNo = photos.numberOf(`item.${key}`);
    const note = item.hilang === 'ya' ? ['Tidak ada/hilang.', item.keterangan].filter(Boolean).join(' ') : item.keterangan;
    Object.assign(data, {
      [`${tpl}Tipe`]: item.tipe ?? '',
      [`${tpl}Seri`]: item.nomorSeri ?? '',
      [`${tpl}Ya`]: box(item.adaDiList === 'ya'),
      [`${tpl}Tdk`]: box(item.adaDiList === 'tidak'),
      [`${tpl}Kondisi`]: item.kondisi ?? '',
      [`${tpl}Ket`]: note ?? '',
      [`${tpl}Foto`]: photoNo ? String(photoNo) : (item.noFoto ?? ''),
    });
  }
  data.lampiran = attachments(photos);
  return data;
}

function form2(doc, photos) {
  const units = (doc.units ?? []).map((u, i) => ({
    no: i + 1,
    noPolisi: u.plat_no,
    brandTipe: [u.unit_brand, u.unit_type].filter(Boolean).join(' / '),
    warna: u.unit_colour,
    vin: u.vin,
    noMotor: u.no_motor,
    keterangan: u.keterangan,
  }));
  return {
    tanggal: formatTanggal(doc.docDate),
    docNo: doc.serialNo,
    namaPengirim: doc.namaPengirim,
    namaPenerima: doc.namaPenerima,
    perusahaanAngkutan: doc.perusahaanAngkutan,
    namaPengemudi: doc.namaPengemudi,
    noSim: doc.noSim,
    noPolTruk: doc.noPolTruk,
    pendamping: doc.pendamping,
    ttdPengirim: doc.namaPengirim ? `(${doc.namaPengirim})` : BLANK_SIGN_SENDER,
    ttdPenerima: doc.namaPenerima ? `(${doc.namaPenerima})` : BLANK_SIGN_RECEIVER,
    hasUnits: units.length > 0,
    jumlahUnit: units.length,
    units,
    ttd: photos.signatures,
    lampiran: attachments(photos),
  };
}

function form3(doc, photos) {
  const unit = doc.units?.[0] ?? {};
  const type = unit.unit_type ?? '';
  const isMaleo = /maleo/i.test(type);
  const isRimau = /rimau/i.test(type);

  const repairs = (doc.perbaikan ?? []).map((r) => ({
    tanggal: formatTanggal(r.tanggal),
    komponen: r.qty > 1 ? `${r.komponen} (x${r.qty})` : r.komponen,
    tindakan: r.tindakan,
    sumber: r.sumber,
    biaya: formatRupiah(r.biaya),
    mekanik: r.mekanik,
    paraf: r.paraf ?? '',
  }));
  while (repairs.length < MIN_REPAIR_ROWS) {
    repairs.push({ tanggal: '', komponen: '', tindakan: '', sumber: '', biaya: '', mekanik: '', paraf: '' });
  }

  const data = {
    docRef: doc.docRef,
    docNo: doc.serialNo,
    waktu: formatTanggalJam(doc.docDate),
    lokasiAsal: doc.lokasiAsal,
    lokasiTujuan: doc.lokasiTujuan,
    tMaleo: box(isMaleo),
    tRimau: box(isRimau),
    tipeLain: type && !isMaleo && !isRimau ? `          Lainnya: ${type}` : '',
    vin: unit.vin ?? '',
    noPolisi: unit.plat_no ?? '',
    odometer: doc.odometer,
    stnkAda: box(doc.stnkAsli === 'ada'),
    stnkTidak: box(doc.stnkAsli === 'tidak'),
    jumlahKunci: doc.jumlahKunci || '……………',
    nyalaYa: box(doc.unitMenyala === 'ya'),
    nyalaTidak: box(doc.unitMenyala === 'tidak'),
    rodaYa: box(doc.rodaBerputar === 'ya'),
    rodaTidak: box(doc.rodaBerputar === 'tidak'),
    perbaikan: repairs,
    periksaNama: doc.pemeriksa?.nama ?? '',
    periksaJabatan: doc.pemeriksa?.jabatan ?? '',
    periksaWaktu: formatTanggalJam(doc.pemeriksa?.waktu),
  };

  for (const [items, source, prefix] of [
    [FISIK_ITEMS, doc.fisik, 'f'],
    [KELISTRIKAN_ITEMS, doc.kelistrikan, 'k'],
  ]) {
    items.forEach((item, i) => {
      const key = `${prefix}${String(i + 1).padStart(2, '0')}`;
      const answer = source?.[item.key] ?? {};
      data[`${key}b`] = box(answer.kondisi === 'baik');
      data[`${key}r`] = box(answer.kondisi === 'rusak');
      data[`${key}t`] = box(answer.kondisi === 'tidak_ada');
      const photoNo = photos.numberOf(`cek.${prefix === 'f' ? 'fisik' : 'kelistrikan'}.${item.key}`);
      data[`${key}c`] = [answer.catatan, photoNo && `(Foto ${photoNo})`].filter(Boolean).join(' ');
    });
  }

  // Kode kondisi ditulis di bawah nama sisi pada diagram (vDepan, vBelakang, ...).
  const codesOf = (side) => doc.tampak?.[side]?.kode ?? [];
  for (const { key, label } of TAMPAK_ITEMS) data[`v${label}`] = codesOf(key).length ? `\n${codesOf(key).join(', ')}` : '';

  data.ttd = photos.signatures;
  data.lampiran = attachments(photos, (slot) => {
    const [kind, a, b] = slot.split('.');
    if (kind === 'tampak') return codesOf(a).join(', ');
    const answer = doc[a]?.[b] ?? {};
    return [labelOf(KONDISI_KOMPONEN, answer.kondisi), answer.catatan].filter(Boolean).join(': ');
  });
  return data;
}

const builders = { form1, form2, form3 };

export const printData = (formKey, doc, photos = []) => builders[formKey](doc, arrangePhotos(formKey, photos));

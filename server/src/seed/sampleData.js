// Data CONTOH (fiktif) untuk mencoba aplikasi. Ditandai agar mudah dihapus.
import { formatPlate, plateKey } from '@fm/shared';

export const SAMPLE_MARK = 'DATA CONTOH';
export const SAMPLE_USER = 'seed';

const AREAS = [
  ['JAKARTA SELATAN', 'JAKARTA', -6.2615, 106.8106],
  ['JAKARTA BARAT', 'JAKARTA', -6.1683, 106.7588],
  ['JAKARTA TIMUR', 'JAKARTA', -6.225, 106.9004],
  ['TANGERANG', 'TANGERANG', -6.1783, 106.6319],
  ['BEKASI', 'BEKASI', -6.2383, 106.9756],
  ['DEPOK', 'DEPOK', -6.4025, 106.7942],
  ['BANDUNG', 'BANDUNG', -6.9175, 107.6191],
];
const MODELS = [
  ['CHARGED', 'MALEO'],
  ['CHARGED', 'MALEO'],
  ['CHARGED', 'RIMAU'],
  ['CHARGED', 'RIMAU'],
  ['MEREK CONTOH', 'TIPE CONTOH'],
];
const STATUSES = ['ACTIVE', 'ACTIVE', 'ACTIVE', 'STANDBY', 'MAINTENANCE', 'RECOVERY', 'RETURNED'];
const CATEGORIES = ['RENTAL', 'RENTAL', 'OPERASIONAL', 'INTERNAL'];
const COLOURS = ['PUTIH', 'HITAM', 'ABU-ABU'];

const pick = (list, i) => list[i % list.length];
const digits = (n, width) => String(n).padStart(width, '0');

export function sampleUnits(count = 40) {
  return Array.from({ length: count }, (_, i) => {
    const n = i + 1;
    const [area, city, lat, lng] = pick(AREAS, i);
    const [brand, type] = pick(MODELS, i);
    const plate = `B${1000 + n}CTH`;
    const latitude = Number((lat + ((n % 5) - 2) * 0.004).toFixed(6));
    const longitude = Number((lng + ((n % 7) - 3) * 0.004).toFixed(6));
    return {
      plat_no: formatPlate(plate),
      plat_key: plateKey(plate),
      unit_brand: brand,
      unit_type: type,
      unit_colour: pick(COLOURS, i),
      vin: `CONTOHVIN${digits(n, 8)}`,
      no_motor: `CTHMTR${digits(n, 6)}`,
      imei: `86000000${digits(n, 7)}`,
      ho_date: new Date(Date.UTC(2026, i % 11, 1 + ((i * 7) % 27))),
      rider_name: `Rider Contoh ${digits(n, 2)}`,
      gender: n % 4 === 0 ? 'P' : 'L',
      no_telepon: `0812000${digits(n, 5)}`,
      nik: `317100000000${digits(n, 4)}`,
      sim: `0000000${digits(n, 5)}`,
      category: pick(CATEGORIES, i),
      project: `PROJECT CONTOH ${pick(['A', 'B', 'C'], i)}`,
      pic: 'PIC Contoh',
      area,
      city,
      status: pick(STATUSES, i + Math.floor(i / 7) * 2),
      battery_type: 'Li-Ion',
      voltage_v: '72',
      capacity_ah: '30',
      energy_capacity_kwh: '2.16',
      battery_id_1: `BAT-CTH-${digits(n, 4)}-1`,
      battery_id_2: `BAT-CTH-${digits(n, 4)}-2`,
      last_location: `${latitude}, ${longitude}`,
      latitude,
      longitude,
      additional_remarks: SAMPLE_MARK,
    };
  });
}

const UNIT_KEYS = [
  'plat_no', 'plat_key', 'unit_brand', 'unit_type', 'unit_colour', 'vin', 'no_motor', 'imei', 'rider_name',
  'no_telepon', 'area', 'category', 'project', 'status', 'battery_type', 'voltage_v', 'capacity_ah',
  'battery_id_1', 'battery_id_2',
];
const snapshot = (unit) => Object.fromEntries(UNIT_KEYS.map((k) => [k, unit[k] ?? '']));

/** Dokumen contoh untuk ketiga form, memakai unit contoh. */
export function sampleDocuments(units) {
  const day = (ago) => {
    const d = new Date(Date.now() - ago * 86400000);
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  };
  const item = (tipe, nomorSeri, adaDiList = 'ya', kondisi = 'B') => ({ tipe, nomorSeri, adaDiList, kondisi });

  const form1 = ['layak', 'layak', 'perbaikan', 'layak', 'rusak', 'layak'].map((kesimpulan, i) => {
    const unit = units[i];
    return {
      docDate: day(i * 6),
      units: [snapshot(unit)],
      kesimpulan,
      items: {
        baterai1: item('Li-Ion 72V 30Ah', unit.battery_id_1, 'ya', 'SB'),
        baterai2: item('Li-Ion 72V 30Ah', unit.battery_id_2),
        charger: item('Charger standar', `CHG-CTH-${i + 1}`),
        bpkb: item('', '', kesimpulan === 'rusak' ? 'tidak' : 'ya'),
        stnk: item('', '', 'ya'),
      },
    };
  });

  const form2 = ['diterima', 'diterima', 'dikirim', 'draft'].map((statusDokumen, i) => ({
    docDate: day(i * 9 + 1),
    statusDokumen,
    namaPengirim: 'Pengirim Contoh',
    namaPenerima: 'Penerima Contoh',
    perusahaanAngkutan: 'PT Angkutan Contoh',
    namaPengemudi: 'Pengemudi Contoh',
    noSim: '000000000001',
    noPolTruk: 'B 9000 CTH',
    pendamping: 'Pendamping Contoh',
    units: units.slice(6 + i * 4, 10 + i * 4).map(snapshot),
  }));

  const form3 = Array.from({ length: 6 }, (_, i) => {
    const unit = units[22 + i];
    const broken = i % 3 === 0;
    const answer = (kondisi = 'baik', catatan = '') => ({ kondisi, catatan });
    return {
      docDate: new Date(day(i * 5).getTime() + 3 * 3600000),
      units: [snapshot(unit)],
      lokasiAsal: 'Fasilitas Blitz (contoh)',
      odometer: String(1200 + i * 345),
      stnkAsli: 'ada',
      jumlahKunci: '2',
      unitMenyala: 'ya',
      rodaBerputar: 'ya',
      fisik: {
        rangka: answer(),
        windshield: broken ? answer('rusak', 'Retak') : answer(),
        spion: broken ? answer('tidak_ada', 'Hilang') : answer(),
        jok: answer(),
      },
      kelistrikan: { lampuDepan: answer(), klakson: answer(), controller: answer() },
      perbaikan: broken
        ? [{ tanggal: day(i * 5), komponen: 'Windshield', tindakan: 'Ganti', sumber: 'Gudang', biaya: 150000, mekanik: 'Mekanik Contoh' }]
        : [],
      pemeriksa: { nama: 'Pemeriksa Contoh', jabatan: 'Mekanik', waktu: day(i * 5) },
    };
  });

  return { form1, form2, form3 };
}

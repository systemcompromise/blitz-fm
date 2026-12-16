// Uji fungsi normalisasi (tanpa database): npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatPlate, formatTanggal, formatTanggalJam, plateKey } from '@fm/shared';
import { dateTimeWib, parseDateText, parseLatLng, parseRupiah } from '../src/utils/parse.js';

const iso = (text) => parseDateText(text).date?.toISOString().slice(0, 10) ?? null;

test('PLAT NO diseragamkan sebelum dibandingkan', () => {
  for (const raw of [' b1234xyz ', 'B 1234 XYZ', 'b-1234-xyz', 'B  1234   XYZ']) {
    assert.equal(plateKey(raw), 'B1234XYZ');
    assert.equal(formatPlate(raw), 'B 1234 XYZ');
  }
});

test('format tanggal campuran menjadi satu format', () => {
  assert.equal(iso('07/03/24'), '2024-03-07');
  assert.equal(iso('12/9/2026'), '2026-09-12');
  assert.equal(iso('28-May-2026'), '2026-05-28');
  assert.equal(iso('28 Mei 2026'), '2026-05-28');
  assert.equal(iso('2026-05-28'), '2026-05-28');
  assert.equal(iso('31/02/2026'), null);
  assert.equal(iso('besok'), null);
  assert.equal(parseDateText('09/28/2026').swapped, true);
});

test('LAST LOCATION dipecah menjadi latitude dan longitude', () => {
  assert.deepEqual(parseLatLng('-6.2, 106.8'), { latitude: -6.2, longitude: 106.8 });
  assert.equal(parseLatLng('di bengkel'), null);
  assert.equal(parseLatLng('-96, 106'), null);
});

test('biaya rupiah', () => {
  assert.equal(parseRupiah('Rp 1.250.000'), 1250000);
  assert.equal(parseRupiah('1.500,5'), 1500.5);
  assert.equal(parseRupiah(''), null);
});

test('waktu ditampilkan dalam WIB', () => {
  const date = dateTimeWib('2026-12-16T00:30');
  assert.equal(date.toISOString(), '2026-12-15T17:30:00.000Z');
  assert.equal(formatTanggal(date), '16/12/2026');
  assert.equal(formatTanggalJam(date), '16/12/2026 00:30');
});

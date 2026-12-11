import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CODE128_PATTERNS,
  deterministicBarcodeFromId,
  encodeCode128B,
  generateLotBarcode,
  normalizeBarcodeText,
} from './barcode.ts';

test('CODE128_PATTERNS tiene 107 patrones con suma exacta de módulos', () => {
  assert.equal(CODE128_PATTERNS.length, 107);
  for (let i = 0; i < 106; i++) {
    const sum = CODE128_PATTERNS[i]
      .split('')
      .reduce((acc, ch) => acc + Number(ch), 0);
    assert.equal(sum, 11, `Patrón ${i} debe sumar 11 módulos`);
  }
  const stopSum = CODE128_PATTERNS[106]
    .split('')
    .reduce((acc, ch) => acc + Number(ch), 0);
  assert.equal(stopSum, 13, 'Patrón STOP debe sumar 13 módulos');
});

test('encodeCode128B codifica con inicio Code B, checksum mod 103 y parada oficial', () => {
  const res = encodeCode128B('MR-123456');
  assert.equal(res.text, 'MR-123456');
  assert.ok(res.modules.startsWith('11010010000'), 'Debe iniciar con Start Code B');
  assert.ok(res.modules.endsWith('1100011101011'), 'Debe terminar con Stop Code');
  // 11 (Start) + 9*11 (chars) + 11 (checksum) + 13 (Stop) = 134 módulos
  assert.equal(res.modules.length, 134);
});

test('normalizeBarcodeText, generateLotBarcode y deterministicBarcodeFromId generan códigos válidos', () => {
  assert.equal(normalizeBarcodeText('Suéter-Á1'), 'Sueter-A1');
  assert.equal(normalizeBarcodeText(''), 'MR-000001');

  const det1 = deterministicBarcodeFromId('lot-1');
  const det2 = deterministicBarcodeFromId('lot-1');
  const det3 = deterministicBarcodeFromId('lot-2');
  assert.equal(det1, det2);
  assert.notEqual(det1, det3);
  assert.match(det1, /^MR-\d{6}$/);

  const rand = generateLotBarcode();
  assert.match(rand, /^MR-\d{6}$/);
});

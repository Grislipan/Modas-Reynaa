// Codificador estándar Code 128B (ISO/IEC 15417) usando anchos de barras/espacios
export const CODE128_PATTERNS: readonly string[] = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
  '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
  '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
  '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
  '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
  '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
  '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
  '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
  '114131', '311141', '411131', '211412', '211214', '211232', '2331112',
];

const START_CODE_B = 104;
const STOP_CODE = 106;

function patternToModules(pattern: string): string {
  let out = '';
  for (let i = 0; i < pattern.length; i++) {
    const width = Number(pattern[i]);
    const bit = i % 2 === 0 ? '1' : '0';
    out += bit.repeat(width);
  }
  return out;
}

/**
 * Normaliza un texto a caracteres imprimibles ASCII 32..126 válidos para Code 128B.
 */
export function normalizeBarcodeText(raw: string): string {
  const cleaned = String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, '')
    .trim();
  return cleaned || 'MR-000001';
}

/**
 * Codifica una cadena en módulos binarios Code 128B ('1' = barra, '0' = espacio).
 */
export function encodeCode128B(value: string): { text: string; modules: string; checksum: number } {
  const text = normalizeBarcodeText(value);
  const codes: number[] = [START_CODE_B];
  let checksum = START_CODE_B;

  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i) - 32;
    codes.push(code);
    checksum += (i + 1) * code;
  }

  const checkDigit = checksum % 103;
  codes.push(checkDigit);
  codes.push(STOP_CODE);

  const modules = codes.map((c) => patternToModules(CODE128_PATTERNS[c])).join('');
  return { text, modules, checksum: checkDigit };
}

/**
 * Genera un código legible único con formato MR-XXXXXX.
 */
export function generateLotBarcode(seed?: string): string {
  if (seed) {
    return deterministicBarcodeFromId(seed);
  }
  const randomPart = Math.floor(100000 + Math.random() * 900000);
  return `MR-${randomPart}`;
}

/**
 * Genera un código determinista MR-XXXXXX a partir del ID de un lote existente.
 */
export function deterministicBarcodeFromId(id: string): string {
  const input = String(id || 'lot-1');
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const num = (Math.abs(hash) % 900000) + 100000;
  return `MR-${num}`;
}

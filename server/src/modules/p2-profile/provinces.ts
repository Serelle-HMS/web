import { PROVINCES, type Province } from '../../data/provinces.js';

export { PROVINCES, type Province };

const provinceNames = new Map(PROVINCES.map(({ code, name }) => [code, name]));

export function isValidProvinceCode(code: string): boolean {
  return provinceNames.has(code);
}

export function getProvinceName(code: string): string | undefined {
  return provinceNames.get(code);
}

import { SLOT_CAPACITY } from './rules.js';

export const CLINIC_INFO = {
  name: 'Phòng khám SERELLE',
  address: 'Khu phố 34, Phường Linh Xuân, TP. Hồ Chí Minh',
  email: 'hotro@serelle.vn',
  capacityPerSlot: SLOT_CAPACITY,
} as const;

export const BANK_ACCOUNT = {
  bankName: 'Vietcombank',
  accountNumber: '0123 4567 890',
  accountName: 'PHONG KHAM SERELLE',
} as const;

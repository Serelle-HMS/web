import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PROVINCES as sharedProvinces } from '../../data/provinces.js';
import { getProvinceName, isValidProvinceCode, PROVINCES } from './provinces.js';
import { upsertProfileSchema, type UpsertProfileInput } from './schema.js';

const validProfile = {
  fullName: 'Nguyễn Văn An',
  dateOfBirth: '2000-02-29',
  gender: 'MALE',
  phone: '0901234567',
  provinceCode: '01',
  ward: 'Phường Hoàn Kiếm',
  street: '12 Hàng Đào',
} satisfies Omit<UpsertProfileInput, 'allergyStatus'>;

describe('upsertProfileSchema', () => {
  it('accepts a phone number with 10 digits starting with zero', () => {
    expect(upsertProfileSchema.parse(validProfile).phone).toBe('0901234567');
  });

  it.each(['090123456', '1901234567', '090123456a'])('rejects phone %s', (phone) => {
    const result = upsertProfileSchema.safeParse({ ...validProfile, phone });
    expect(result.error?.issues).toMatchObject([{ path: ['phone'] }]);
  });

  describe('dateOfBirth', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-12-03T17:00:00.000Z'));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it.each(['2000-02-29', '2026-12-04'])('accepts date %s', (dateOfBirth) => {
      expect(upsertProfileSchema.parse({ ...validProfile, dateOfBirth }).dateOfBirth).toBe(
        dateOfBirth,
      );
    });

    it.each(['29/02/2000', '2025-02-30', '2026-12-05'])('rejects date %s', (dateOfBirth) => {
      const result = upsertProfileSchema.safeParse({ ...validProfile, dateOfBirth });
      expect(result.error?.issues).toMatchObject([{ path: ['dateOfBirth'] }]);
    });
  });

  it.each(['01', '79', '96'])('accepts province code %s', (provinceCode) => {
    expect(upsertProfileSchema.parse({ ...validProfile, provinceCode }).provinceCode).toBe(
      provinceCode,
    );
  });

  it.each(['02', '99'])('rejects province code %s', (provinceCode) => {
    const result = upsertProfileSchema.safeParse({ ...validProfile, provinceCode });
    expect(result.error?.issues).toMatchObject([{ path: ['provinceCode'] }]);
  });

  it('accepts HAS with an allergy note', () => {
    const allergyNote = 'Dị ứng đậu phộng';
    expect(
      upsertProfileSchema.parse({ ...validProfile, allergyStatus: 'HAS', allergyNote }).allergyNote,
    ).toBe(allergyNote);
  });

  it.each([{}, { allergyNote: null }, { allergyNote: '   ' }])(
    'rejects HAS without a nonblank allergy note (%j)',
    (note) => {
      const result = upsertProfileSchema.safeParse({
        ...validProfile,
        allergyStatus: 'HAS',
        ...note,
      });
      expect(result.error?.issues).toMatchObject([{ path: ['allergyNote'] }]);
    },
  );

  it.each(['NONE', 'UNDECLARED'])('accepts %s without an allergy note', (allergyStatus) => {
    expect(upsertProfileSchema.parse({ ...validProfile, allergyStatus }).allergyStatus).toBe(
      allergyStatus,
    );
  });
});

describe('province lookup', () => {
  it('re-exports the shared list of 34 provinces and cities', () => {
    expect(PROVINCES).toBe(sharedProvinces);
    expect(PROVINCES).toHaveLength(34);
  });

  it.each(sharedProvinces)('recognizes $code and returns $name', ({ code, name }) => {
    expect(isValidProvinceCode(code)).toBe(true);
    expect(getProvinceName(code)).toBe(name);
  });

  it.each(['02', '99'])('does not recognize province code %s', (code) => {
    expect(isValidProvinceCode(code)).toBe(false);
    expect(getProvinceName(code)).toBeUndefined();
  });
});

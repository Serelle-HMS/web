import { describe, expect, it } from 'vitest';
import { doctorPatientsQuerySchema } from './schema.js';
import { calculateAge } from './service.js';

describe('d6a-patients — unit tests', () => {
  it('calculateAge tính đúng tuổi trước và sau sinh nhật trong năm', () => {
    expect(calculateAge('1995-04-12', '2026-12-07')).toBe(31);
    expect(calculateAge('1995-12-07', '2026-12-07')).toBe(31);
    expect(calculateAge('1995-12-08', '2026-12-07')).toBe(30);
    expect(calculateAge('2026-12-07', '2026-12-07')).toBe(0);
  });

  it('doctorPatientsQuerySchema gán giá trị mặc định và kiểm tra filter/page hợp lệ', () => {
    expect(doctorPatientsQuerySchema.parse({})).toEqual({
      q: '',
      filter: 'ALL',
      page: 1,
    });

    expect(
      doctorPatientsQuerySchema.parse({ q: '  Nguyễn  ', filter: 'FOLLOW_UP', page: '2' }),
    ).toEqual({
      q: 'Nguyễn',
      filter: 'FOLLOW_UP',
      page: 2,
    });

    expect(doctorPatientsQuerySchema.safeParse({ filter: 'INVALID' }).success).toBe(false);
    expect(doctorPatientsQuerySchema.safeParse({ page: '0' }).success).toBe(false);
    expect(doctorPatientsQuerySchema.safeParse({ page: '-1' }).success).toBe(false);
    expect(doctorPatientsQuerySchema.safeParse({ page: 'abc' }).success).toBe(false);
  });
});

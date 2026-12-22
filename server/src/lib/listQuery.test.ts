import { describe, expect, it } from 'vitest';
import { containsText, pageSchema, searchTextSchema } from './listQuery.js';

describe('lib/listQuery · tham số danh sách', () => {
  it('tìm không phân biệt hoa thường và coi %, _, \\ là chữ thường', () => {
    expect(containsText('50%_a\\b')).toEqual({ contains: '50\\%\\_a\\\\b', mode: 'insensitive' });
  });

  it('từ khóa được cắt khoảng trắng và đưa về dạng dựng sẵn, mặc định rỗng', () => {
    expect(searchTextSchema.parse(`  ${'Bùi'.normalize('NFD')}  `)).toBe('Bùi');
    expect(searchTextSchema.parse(undefined)).toBe('');
  });

  it('số trang phải là số nguyên dương trong giới hạn', () => {
    expect(pageSchema.parse('3')).toBe(3);
    for (const value of ['0', '-1', '1.5', 'abc', '1e12']) {
      expect(pageSchema.safeParse(value).success).toBe(false);
    }
  });
});

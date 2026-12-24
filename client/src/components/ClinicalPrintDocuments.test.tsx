import { describe, expect, it } from 'vitest';
import { parseDosingSchedule, parseStructuredLabResults } from '../lib/clinicalPrint';

describe('Bản in bệnh án', () => {
  it('không suy diễn số viên khi API chỉ cung cấp cách dùng dạng văn bản', () => {
    expect(parseDosingSchedule('2 viên/ngày', 'Uống buổi sáng')).toEqual({
      morning: '—',
      noon: '—',
      evening: '—',
      summary: '2 viên/ngày',
    });
  });

  it('chỉ gắn nhãn bình thường nếu API ghi rõ, không tự đánh giá kết quả xét nghiệm', () => {
    const { markers, notes } = parseStructuredLabResults(
      'ALT | 46 | U/L | ≤ 40\nWBC | 7.4 | G/L | 4–10 | NORMAL\nGhi chú',
    );
    expect(markers.map(({ flag }) => flag)).toEqual(['UNSPECIFIED', 'NORMAL']);
    expect(notes).toEqual(['Ghi chú']);
  });
});

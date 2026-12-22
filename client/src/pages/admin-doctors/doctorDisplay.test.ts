import { describe, expect, it } from 'vitest';
import { doctorExperience, doctorInitials } from './doctorDisplay';

describe('client/src/pages/admin-doctors/doctorDisplay.ts', () => {
  it('viết tắt từ đầu và từ cuối của họ tên', () => {
    expect(doctorInitials('Phạm Thu Hằng')).toBe('PH');
    expect(doctorInitials('  đặng quốc hùng ')).toBe('ĐH');
    expect(doctorInitials('An')).toBe('A');
  });

  it('rút số năm kinh nghiệm từ câu giới thiệu', () => {
    expect(doctorExperience('Hơn 12 năm kinh nghiệm khám tiêu hóa.')).toBe('12 năm');
    expect(doctorExperience('7 năm')).toBe('7 năm');
    expect(doctorExperience('Từng công tác tại Bệnh viện Chợ Rẫy')).toBe(
      'Từng công tác tại Bệnh viện Chợ Rẫy',
    );
    expect(doctorExperience('  ')).toBeNull();
  });
});

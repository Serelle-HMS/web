import { describe, expect, it } from 'vitest';
import { officialProfileUrl } from './specialty-doctor-profiles';
import { bookingDates, schedulePath } from './clinicDoctors';
import { isWeekday, isWithinBookingWindow } from './time';

describe('Chọn bác sĩ', () => {
  it('chỉ mở liên kết hồ sơ chính thức', () => {
    const url = 'https://tamanhhospital.vn/chuyen-gia/do-minh-hung/';
    expect(officialProfileUrl(url)).toBe(url);
    expect(officialProfileUrl(null)).toBeUndefined();
    expect(
      officialProfileUrl('https://tamanhhospital.vn.example.org/chuyen-gia/test/'),
    ).toBeUndefined();
    expect(officialProfileUrl('javascript:alert(1)')).toBeUndefined();
  });
  it('giữ cả bác sĩ và chuyên khoa sau khi chọn ngày', () => {
    const specialty = { id: 2 },
      doctor = { id: 3 };
    const [date] = bookingDates().keys();
    const path = new URL(schedulePath(specialty.id, doctor.id, date), 'http://localhost');
    expect(Object.fromEntries(path.searchParams)).toEqual({
      specialtyId: String(specialty.id),
      doctorId: String(doctor.id),
      preferredDoctorId: String(doctor.id),
      date,
    });
  });
  it('chỉ tạo ngày làm việc trong thời gian nhận lịch', () => {
    const dates = [...bookingDates().keys()];
    expect(dates.length).toBeGreaterThan(0);
    expect(dates.every((date) => isWeekday(date) && isWithinBookingWindow(date))).toBe(true);
  });
});

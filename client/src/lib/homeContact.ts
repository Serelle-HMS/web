const locationName = 'Trường Đại học Công nghệ Thông tin – ĐHQG-HCM';

export const clinicAddress = 'Khu phố 34, Phường Linh Xuân, TP. Hồ Chí Minh';
export const clinicDays = 'Thứ 2 – Thứ 6';
export const clinicTimes = '07:00–11:00 và 13:00–17:00';
export const clinicHours = `${clinicDays}, ${clinicTimes}`;
const destination = encodeURIComponent(`${locationName}, ${clinicAddress}`);
export const clinicDirections = `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
export const clinicMap = `https://www.google.com/maps?q=${destination}&hl=vi&z=16&output=embed`;
export const supportEmail = 'hotro@serelle.vn';
export const bookingFaq = '/huong-dan-dat-lich#cau-hoi-thuong-gap';

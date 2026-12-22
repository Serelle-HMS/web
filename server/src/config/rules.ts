// Hai file rules.ts phía server và client phải giống nhau. Sửa một bên thì sửa cả bên kia.

export const SLOT_CAPACITY = 15;
export const ALMOST_FULL_THRESHOLD = 3;

export const TIME_SLOTS = ['07:00', '09:00', '13:00', '15:00'] as const;
export type TimeSlot = (typeof TIME_SLOTS)[number];

export const SLOT_END: Record<TimeSlot, string> = {
  '07:00': '09:00',
  '09:00': '11:00',
  '13:00': '15:00',
  '15:00': '17:00',
};

// Mục 5.44: số chỗ của một bác sĩ trong một tuần (4 khung x 5 ngày x 15 người).
export const DOCTOR_WEEKLY_CAPACITY = TIME_SLOTS.length * 5 * SLOT_CAPACITY;
// Mục 5.48: học hàm chọn được khi tạo tài khoản bác sĩ.
export const DOCTOR_TITLES = ['BS.', 'ThS. BS.', 'TS. BS.'] as const;

// Ticket SE-105: khoảng giá khám quản trị viên được đặt (đồng).
export const SPECIALTY_PRICE_MIN = 1_000;
export const SPECIALTY_PRICE_MAX = 10_000_000;

export const BOOKING_WINDOW_DAYS = 30;
export const MAX_PENDING_PER_PATIENT = 1;
export const PAGE_SIZE = 10;
// Mục 5.46: danh sách bệnh nhân, lịch đặt khám, giao dịch và tài khoản bác sĩ ở cổng quản trị.
export const ADMIN_PAGE_SIZE = 8;
// Mục 5.42: khoảng ngày tự chọn dài tối đa (tính cả hai đầu).
export const CUSTOM_PERIOD_MAX_DAYS = 366;

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
export const MAX_IMAGES_PER_VISIT = 10;
export const ALLOWED_IMAGE_TYPES = ['image/jpeg'] as const;

export const FOLLOW_UP_MAX_DAYS = 180;
export const NOTIFICATION_PAGE_LIMIT = 20;
export const SUMMARY_MAX_LENGTH = 80;
export const REMINDER_SEND_HOUR = '08:00';
export const PASSWORD_MIN_LENGTH = 6;

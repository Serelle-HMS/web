// Tạo thông tin cá nhân giả cho bệnh nhân demo.
import type { AllergyStatus, Gender } from '@prisma/client';
import { PROVINCES } from '../../data/provinces.js';
import { dayjs, toDbDate } from '../../lib/time.js';
import type { Random } from './random.js';

const FAMILY_NAMES = [
  ['Nguyễn', 31],
  ['Trần', 12],
  ['Lê', 10],
  ['Phạm', 7],
  ['Hoàng', 5],
  ['Huỳnh', 5],
  ['Phan', 5],
  ['Vũ', 4],
  ['Võ', 4],
  ['Đặng', 3],
  ['Bùi', 3],
  ['Đỗ', 3],
  ['Hồ', 2],
  ['Ngô', 2],
  ['Dương', 2],
  ['Lý', 2],
] as const;

const MIDDLE_NAMES: Record<Gender, readonly string[]> = {
  MALE: ['Văn', 'Hữu', 'Đức', 'Minh', 'Quang', 'Gia', 'Quốc', 'Thanh', 'Anh', 'Công'],
  FEMALE: ['Thị', 'Ngọc', 'Thu', 'Thanh', 'Minh', 'Kim', 'Thùy', 'Phương', 'Bảo', 'Mỹ'],
};

const GIVEN_NAMES: Record<Gender, readonly string[]> = {
  MALE: [
    'An',
    'Bình',
    'Cường',
    'Dũng',
    'Duy',
    'Hải',
    'Hiếu',
    'Hoàng',
    'Huy',
    'Khang',
    'Khoa',
    'Long',
    'Nam',
    'Phát',
    'Phúc',
    'Quân',
    'Sơn',
    'Tài',
    'Thành',
    'Tuấn',
  ],
  FEMALE: [
    'Anh',
    'Chi',
    'Dung',
    'Giang',
    'Hà',
    'Hạnh',
    'Hoa',
    'Hương',
    'Lan',
    'Linh',
    'Mai',
    'My',
    'Nga',
    'Ngân',
    'Nhi',
    'Quyên',
    'Thảo',
    'Trang',
    'Uyên',
    'Vy',
  ],
};

const HCMC_WARDS = [
  'Phường Linh Xuân',
  'Phường Thủ Đức',
  'Phường Sài Gòn',
  'Phường Bến Thành',
  'Phường Tân Định',
  'Phường Gia Định',
  'Phường Bình Thạnh',
  'Phường Tân Bình',
  'Phường Phú Nhuận',
  'Phường Chợ Lớn',
];
const OTHER_WARDS = ['Phường Trung Tâm', 'Phường Tân Lập', 'Phường Hòa Bình', 'Xã Tân Phú'];
const STREETS = [
  'Lê Lợi',
  'Nguyễn Huệ',
  'Trần Hưng Đạo',
  'Võ Văn Ngân',
  'Phạm Văn Đồng',
  'Hai Bà Trưng',
  'Lý Thường Kiệt',
  'Nguyễn Trãi',
];
const ALLERGY_NOTES = ['Penicillin', 'Aspirin', 'Hải sản', 'Đậu phộng', 'Phấn hoa', 'Sulfamid'];

// Mục 5.49: Dưới 18 khoảng 9%, 18–29 22%, 30–44 27%, 45–59 24%, từ 60 trở lên 18%.
const AGE_GROUPS: readonly (readonly [readonly [number, number], number])[] = [
  [[1, 17], 9],
  [[18, 29], 22],
  [[30, 44], 27],
  [[45, 59], 24],
  [[60, 85], 18],
];

export interface DemoPerson {
  fullName: string;
  dateOfBirth: Date;
  gender: Gender;
  phone: string;
  provinceCode: string;
  ward: string;
  street: string;
  allergyStatus: AllergyStatus;
  allergyNote: string | null;
}

export function createPerson(random: Random, today: string): DemoPerson {
  const gender: Gender = random.chance(0.52) ? 'FEMALE' : 'MALE';
  const fullName = [
    random.weighted(FAMILY_NAMES),
    random.pick(MIDDLE_NAMES[gender]),
    random.pick(GIVEN_NAMES[gender]),
  ].join(' ');

  const [minAge, maxAge] = random.weighted(AGE_GROUPS);
  const dateOfBirth = toDbDate(
    dayjs
      .utc(today)
      .subtract(random.int(minAge, maxAge), 'year')
      .subtract(random.int(0, 364), 'day')
      .format('YYYY-MM-DD'),
  );

  const provinceCode = random.chance(0.7) ? '79' : random.pick(PROVINCES).code;
  const allergyStatus = random.weighted<AllergyStatus>([
    ['NONE', 80],
    ['HAS', 12],
    ['UNDECLARED', 8],
  ]);

  return {
    fullName,
    dateOfBirth,
    gender,
    phone: `0${random.pick(['3', '5', '7', '8', '9'])}${String(random.int(0, 99_999_999)).padStart(8, '0')}`,
    provinceCode,
    ward: random.pick(provinceCode === '79' ? HCMC_WARDS : OTHER_WARDS),
    street: `${random.int(1, 300)} ${random.pick(STREETS)}`,
    allergyStatus,
    allergyNote: allergyStatus === 'HAS' ? random.pick(ALLERGY_NOTES) : null,
  };
}

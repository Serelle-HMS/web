import { z } from 'zod';
import { dayjs, todayVN, VN_TIMEZONE } from '../../lib/time.js';
import { isValidProvinceCode } from './provinces.js';

export const upsertProfileSchema = z
  .object(
    {
      fullName: z
        .string('Vui lòng nhập họ và tên.')
        .trim()
        .min(1, 'Vui lòng nhập họ và tên.')
        .max(120, 'Họ và tên không được vượt quá 120 ký tự.'),
      dateOfBirth: z
        .string('Vui lòng nhập ngày sinh.')
        .trim()
        .refine((val) => /^\d{4}-\d{2}-\d{2}$/.test(val), {
          error: 'Ngày sinh phải có định dạng YYYY-MM-DD.',
          abort: true,
        })
        .refine(
          (val) => {
            const parsed = dayjs.tz(val, 'YYYY-MM-DD', VN_TIMEZONE);
            return parsed.isValid() && parsed.format('YYYY-MM-DD') === val;
          },
          { error: 'Ngày sinh không hợp lệ.', abort: true },
        )
        .refine((val) => val <= todayVN(), 'Ngày sinh không được ở trong tương lai.'),
      gender: z.enum(['MALE', 'FEMALE'], 'Vui lòng chọn giới tính hợp lệ.'),
      phone: z
        .string('Vui lòng nhập số điện thoại.')
        .trim()
        .regex(/^0\d{9}$/, 'Số điện thoại phải có 10 chữ số và bắt đầu bằng số 0.'),
      provinceCode: z
        .string('Vui lòng chọn tỉnh hoặc thành phố.')
        .trim()
        .refine(isValidProvinceCode, 'Tỉnh hoặc thành phố không hợp lệ.'),
      ward: z
        .string('Vui lòng nhập phường hoặc xã.')
        .trim()
        .min(1, 'Vui lòng nhập phường hoặc xã.')
        .max(120, 'Tên phường hoặc xã không được vượt quá 120 ký tự.'),
      street: z
        .string('Vui lòng nhập số nhà và tên đường.')
        .trim()
        .min(1, 'Vui lòng nhập số nhà và tên đường.')
        .max(200, 'Địa chỉ đường không được vượt quá 200 ký tự.'),
      allergyStatus: z
        .enum(['NONE', 'HAS', 'UNDECLARED'], 'Vui lòng chọn tình trạng dị ứng hợp lệ.')
        .default('UNDECLARED'),
      allergyNote: z
        .string('Ghi chú dị ứng phải là văn bản.')
        .trim()
        .max(500, 'Ghi chú dị ứng không được vượt quá 500 ký tự.')
        .nullish(),
    },
    'Vui lòng gửi thông tin hồ sơ bệnh nhân hợp lệ.',
  )
  .superRefine(({ allergyStatus, allergyNote }, ctx) => {
    if (allergyStatus === 'HAS' && !allergyNote) {
      ctx.addIssue({
        code: 'custom',
        path: ['allergyNote'],
        message: 'Vui lòng nhập thông tin dị ứng.',
      });
    }
  });

export type UpsertProfileInput = z.infer<typeof upsertProfileSchema>;

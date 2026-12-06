# Hướng dẫn kiểm thử tự động — SERELLE

Tài liệu này mô tả khung kiểm thử tự động dùng chung cho cả máy chủ (`server`) và giao diện (`client`) trong repo `Serelle-HMS/web`.

## 1. Ba loại test và quy ước tên file

| Loại              | Chạy ở đâu | Có dùng database không                 | Tên file                                    |
| ----------------- | ---------- | -------------------------------------- | ------------------------------------------- |
| Unit test máy chủ | `server`   | Không                                  | `*.test.ts`, đặt cạnh file nguồn            |
| Test API máy chủ  | `server`   | Có, database test riêng `serelle_test` | `*.api.test.ts`, đặt trong thư mục module   |
| Test giao diện    | `client`   | Không, API được giả lập                | `*.test.tsx`, đặt cạnh component hoặc trang |

## 2. Cách chạy test

Chạy từ thư mục gốc của repo:

```bash
# Chạy toàn bộ test (unit server, API server, client)
npm test

# Chỉ chạy test phía máy chủ (cả unit và API)
npm run test:server

# Chỉ chạy test phía giao diện
npm run test:client

# Chỉ chạy test API máy chủ
npm run test:api -w server

# Chỉ chạy unit test máy chủ (không cần PostgreSQL)
npm run test:unit -w server

# Chạy chế độ theo dõi khi đang viết test
npm run test:watch -w server
npm run test:watch -w client
```

**Lưu ý về database khi chạy test API:**

- Test API cần PostgreSQL đang chạy trên máy và file `.env` có `DATABASE_URL` (hoặc đặt biến `TEST_DATABASE_URL`).
- Nếu không đặt `TEST_DATABASE_URL`, khung test tự lấy tên database trong `DATABASE_URL` rồi thêm hậu tố `_test` (ví dụ `serelle` thành `serelle_test`).
- Trước khi chạy test API, khung test tự tạo database `serelle_test` nếu chưa có và áp migration bằng `prisma migrate deploy`, sau đó `TRUNCATE` toàn bộ bảng dữ liệu trước mỗi test case.
- Test **không bao giờ chạm vào database phát triển `serelle`**. Code tự từ chối chạy ngay lập tức nếu tên database test không kết thúc bằng `_test`.

## 3. Các hàm dùng chung

### Máy chủ (`server/src/test/`)

- `api()`: trả về client Supertest gọi trực tiếp tới `app`, dùng cho các API công khai.

  ```ts
  const res = await api().get('/api/health');
  ```

- `apiAs(user)`: trả về bộ hàm `get`, `post`, `put`, `patch`, `delete` đã gắn sẵn cookie đăng nhập `serelle_token` cho `user`.

  ```ts
  const { user } = await createPatient();
  const res = await apiAs(user).get('/api/auth/me');
  ```

- `authCookie(user)`: tạo chuỗi cookie `serelle_token=<jwt>` để gắn thủ công vào header `Cookie` khi cần test middleware hoặc app riêng.

  ```ts
  const res = await api().get('/api/auth/me').set('Cookie', authCookie(user));
  ```

- `expectApiError(res, status, code, fields?)`: kiểm tra mã HTTP, cấu trúc `{ error: { code, message } }` và danh sách khóa lỗi trong `error.fields` (nếu có).

  ```ts
  expectApiError(res, 400, 'VALIDATION_ERROR', ['email']);
  ```

- `createSpecialty(overrides?)`: tạo bản ghi chuyên khoa trong database test (mặc định giá `300000`).

  ```ts
  const specialty = await createSpecialty({ name: 'Nội tổng quát', price: 350_000 });
  ```

- `createPatient(overrides?)`: tạo `User` vai trò `PATIENT` và hồ sơ `Patient` đầy đủ (mật khẩu mặc định `TEST_PASSWORD = 'serelle123'`).

  ```ts
  const { user, patient } = await createPatient({ fullName: 'Nguyễn Thị Hoa' });
  ```

- `createUserWithoutProfile(overrides?)`: tạo tài khoản `PATIENT` chưa có hồ sơ bệnh nhân (dùng để test `PROFILE_REQUIRED` và `hasProfile: false`).

  ```ts
  const { user } = await createUserWithoutProfile({ email: 'moi@serelle.test' });
  ```

- `createDoctor(overrides?)`: tạo `User` vai trò `DOCTOR`, bản ghi `Doctor` và tự tạo `Specialty` nếu không truyền sẵn.

  ```ts
  const { user, doctor, specialty } = await createDoctor({ room: 'P.305' });
  ```

- `createAppointment(overrides)`: tạo phiếu khám theo ngày `YYYY-MM-DD` ở trạng thái `PENDING_PAYMENT`, `PAID` (mặc định `paid = true`, tự tăng `ticketNumber` theo số phiếu đã có số trong cùng bác sĩ/ngày/khung giờ, gán `visitStatus: 'WAITING'` và tạo `Payment`) hoặc `CANCELLED` (mặc định `paid = false`; truyền `paid: true` khi cần phiếu hủy sau thanh toán để giữ `ticketNumber`, tạo `Payment` trạng thái `REFUNDED` với `refundedAt = cancelledAt` và giữ `visitStatus: null`).

  ```ts
  const paidAppointment = await createAppointment({
    patient,
    doctor,
    date: '2026-12-07',
    status: 'PAID',
  });

  const refundedAppointment = await createAppointment({
    patient,
    doctor,
    date: '2026-12-07',
    status: 'CANCELLED',
    paid: true,
  });
  ```

- `freezeTime(isoWithOffset)`: cố định `Date` về một mốc giờ cụ thể (không giả lập `setTimeout`); `setup-api.ts` tự khôi phục thời gian thật sau mỗi test.

  ```ts
  freezeTime('2026-12-07T08:30:00+07:00');
  ```

- `outbox`: mảng chứa mọi email được gửi qua `sendMail` trong lúc chạy test API (không gửi SMTP thật, tự xóa sạch trước mỗi test).

  ```ts
  expect(outbox).toHaveLength(1);
  expect(outbox[0].to).toBe(user.email);
  ```

### Giao diện (`client/src/test/`)

- `mockApi(routes)`: giả lập `fetch` theo khóa `'METHOD /duong-dan'` (ưu tiên khớp cả query string trước, sau đó khớp theo pathname); gọi route chưa khai báo sẽ báo lỗi rõ ràng.

  ```ts
  const fetchMock = mockApi({
    'GET /api/specialties': { body: { items: [] } },
  });
  ```

- `apiError(status, code, message?, fields?)`: tạo phản hồi lỗi chuẩn `{ status, body: { error: { code, message?, fields? } } }` để dùng trong `mockApi`.

  ```ts
  mockApi({ 'POST /api/auth/login': apiError(401, 'INVALID_CREDENTIALS') });
  ```

- `requestBodies(fetchMock, routeKey)`: lấy danh sách body JSON đã gửi lên một API cụ thể để kiểm tra payload.

  ```ts
  expect(requestBodies(fetchMock, 'POST /api/auth/login')).toEqual([
    { email: 'a@serelle.test', password: 'serelle123' },
  ]);
  ```

- `renderWithProviders(ui, options?)`: render trang hoặc component trong đủ provider (`QueryClientProvider`, `ToastProvider`, `AuthProvider`, `MemoryRouter`) kèm `<div data-testid="location">` để kiểm tra chuyển hướng.

  ```tsx
  const { user, fetchMock } = renderWithProviders(<LoginPage />, {
    route: '/dang-nhap',
    authUser: null,
    api: { 'POST /api/auth/login': apiError(401, 'INVALID_CREDENTIALS') },
  });
  ```

## 4. Yêu cầu bắt buộc cho mỗi module máy chủ

Mỗi module trong `server/src/modules/<tên-module>/` cần có file `<tên-module>.api.test.ts` phủ đủ các nhóm sau:

1. **Trường hợp thành công:** kiểm tra mã HTTP và đúng tên trường dữ liệu trả về theo wiki **Danh sách API**.
2. **Từng mã lỗi riêng của API:** kiểm tra mọi mã lỗi nghiệp vụ và lỗi đầu vào mà API đó khai báo trong Danh sách API bằng `expectApiError`.
3. **Phân quyền:**
   - Chưa đăng nhập trả `401 UNAUTHENTICATED`.
   - Sai vai trò (`PATIENT` gọi API bác sĩ hoặc ngược lại) trả `403 FORBIDDEN`.
   - Truy cập dữ liệu của người dùng khác trả `403 FORBIDDEN` hoặc `404 NOT_FOUND` đúng theo Danh sách API.
4. **Quy tắc phụ thuộc ngày giờ:** luôn dùng `freezeTime(...)`, không để kết quả test phụ thuộc ngày giờ thực tế của máy chạy test.
5. **API có gửi email:** kiểm tra `outbox` có đúng người nhận, tiêu đề và nội dung cần thiết.

## 5. Yêu cầu cho mỗi trang giao diện

Mỗi trang trong `client/src/pages/` nên có file `*.test.tsx` đặt cạnh file trang để kiểm tra:

1. **Trạng thái đang tải** (loading / nút bị vô hiệu hóa khi đang gửi).
2. **Trạng thái trống** (khi danh sách trả về rỗng).
3. **Hiển thị lỗi từ API** (lỗi chung và lỗi từng trường `fields`).
4. **Thao tác chính của trang** (nhập biểu mẫu, gửi đúng payload, hiển thị thông báo và chuyển hướng đúng đường dẫn).

## 6. Ví dụ hoàn chỉnh

### Ví dụ test API máy chủ (`server/src/modules/p1-auth/p1-auth.api.test.ts`)

```ts
import { describe, expect, it } from 'vitest';
import { api, apiAs, expectApiError } from '../../test/api.js';
import { createPatient, TEST_PASSWORD } from '../../test/factories.js';

describe('p1-auth — đăng nhập và phiên làm việc', () => {
  it('đăng nhập đúng mật khẩu trả 200 kèm thông tin hồ sơ', async () => {
    const { user, patient } = await createPatient({ fullName: 'Nguyễn Thị Hoa' });

    const res = await api().post('/api/auth/login').send({
      email: user.email,
      password: TEST_PASSWORD,
    });

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({
      id: user.id,
      email: user.email,
      role: 'PATIENT',
      fullName: patient.fullName,
      hasProfile: true,
    });
  });

  it('trả 401 INVALID_CREDENTIALS khi sai mật khẩu', async () => {
    const { user } = await createPatient();

    const res = await api().post('/api/auth/login').send({
      email: user.email,
      password: 'sai-mat-khau',
    });

    expectApiError(res, 401, 'INVALID_CREDENTIALS');
  });

  it('GET /api/auth/me trả 200 khi đã đăng nhập bằng apiAs', async () => {
    const { user } = await createPatient();

    const res = await apiAs(user).get('/api/auth/me');

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(user.email);
  });
});
```

### Ví dụ test giao diện (`client/src/pages/LoginPage.test.tsx`)

```tsx
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { apiError, requestBodies } from '../test/mockApi';
import { renderWithProviders } from '../test/render';
import { LoginPage } from './LoginPage';

describe('LoginPage', () => {
  it('hiện thông báo lỗi khi sai mật khẩu', async () => {
    const { user } = renderWithProviders(<LoginPage />, {
      route: '/dang-nhap',
      api: {
        'POST /api/auth/login': apiError(401, 'INVALID_CREDENTIALS'),
      },
    });

    await user.type(screen.getByLabelText(/^Email/), 'benhnhan@serelle.test');
    await user.type(screen.getByLabelText(/^Mật khẩu/), 'sai-mat-khau');
    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));

    expect(await screen.findByText('Email hoặc mật khẩu không đúng.')).toBeInTheDocument();
  });

  it('chuyển hướng và gửi đúng payload khi bệnh nhân đăng nhập thành công', async () => {
    const { user, fetchMock } = renderWithProviders(<LoginPage />, {
      route: '/dang-nhap',
      api: {
        'POST /api/auth/login': {
          body: {
            user: {
              id: 1,
              email: 'benhnhan@serelle.test',
              role: 'PATIENT',
              fullName: 'Nguyễn Thị Hoa',
              avatarUrl: null,
              hasProfile: true,
            },
          },
        },
      },
    });

    await user.type(screen.getByLabelText(/^Email/), 'benhnhan@serelle.test');
    await user.type(screen.getByLabelText(/^Mật khẩu/), 'serelle123');
    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));

    expect(await screen.findByTestId('location')).toHaveTextContent('/dat-lich/chuyen-khoa');
    expect(requestBodies(fetchMock, 'POST /api/auth/login')).toEqual([
      { email: 'benhnhan@serelle.test', password: 'serelle123' },
    ]);
  });
});
```

# Dữ liệu seed mẫu (`server/prisma/seed/data`)

Thư mục này chứa dữ liệu JSON đầu vào cho lệnh `npm run seed`. Hiện mỗi file đã có sẵn bản ghi mẫu đánh dấu `[Mẫu]` để đúng cấu trúc loader; người phụ trách cần thay bằng dữ liệu thật đầy đủ trước hạn.

## Phân công và hạn hoàn thành

| Tệp / thư mục                                                                  | Người phụ trách | Ticket  | Hạn            |
| ------------------------------------------------------------------------------ | --------------- | ------- | -------------- |
| `specialties.json` (mô tả, phạm vi, lưu ý cho 6 khoa)                          | Thanh Minh      | `SE-81` | **06/12/2026** |
| `doctors.json` (kinh nghiệm, chuyên sâu, tag, ảnh cho 12 bác sĩ)               | Thanh Minh      | `SE-81` | **06/12/2026** |
| `patients.json` (tài khoản và hồ sơ bệnh nhân mẫu)                             | Thanh Minh      | `SE-81` | **06/12/2026** |
| `appointments.json` (lịch hẹn quá khứ / hôm nay / sắp tới, kết quả, đơn thuốc) | Thanh Minh      | `SE-81` | **06/12/2026** |
| `server/prisma/seed/images/*.jpg` (ảnh cận lâm sàng JPG mẫu)                   | Thanh Minh      | `SE-81` | **06/12/2026** |
| `articles.json` + ảnh bìa `client/public/images/articles/*.jpg`                | Bảo Long        | `SE-65` | Trong Sprint 2 |

## Quy ước trường trong `appointments.json`

- `dayOffset`: số ngày lệch so với hôm nay theo giờ Việt Nam (`0` = hôm nay, âm = quá khứ, dương = tương lai). Nếu ngày rơi vào Thứ 7 hoặc Chủ Nhật, loader tự dời sang **Thứ 2 kế tiếp** (khi `dayOffset >= 0`) hoặc **Thứ 6 trước đó** (khi `dayOffset < 0`).
- `followUpDayOffset`: số ngày lệch so với hôm nay cho ngày tái khám (cùng quy tắc tránh cuối tuần), hoặc `null`.
- `images`: mảng tên tệp `.jpg` đặt trong `server/prisma/seed/images/`. Khi chạy seed, loader tự chép tệp sang `server/uploads/` và lưu `ExamImage`.
- `ticketNumber`, `invoiceNumber`, và `price` (theo chuyên khoa) được loader tự sinh.

## Cách chạy lại seed

Lệnh `npm run seed` có tính **idempotent** (chạy nhiều lần không tạo bản ghi trùng):

```bash
# Chạy lại seed sau khi sửa các file JSON
npm run seed

# Hoặc tạo mới schema + seed từ đầu
npm run db:setup
```

## Danh sách bác sĩ cho mô phỏng đặt lịch (SE-86)

`directory.json` bổ sung 30 hồ sơ từ danh sách Tâm Anh của bản local vào 6 chuyên khoa.
Mỗi hồ sơ lưu liên kết nguồn trong `profileUrl`. Seed dùng mã cuối đường dẫn làm định danh tài khoản nội bộ để chạy lại vẫn giữ cùng bác sĩ và lịch hẹn.
Khung giờ và sức chứa do luồng P5 của SERELLE tính. Các lượt đặt trong đồ án là mô phỏng, không gửi tới bệnh viện.

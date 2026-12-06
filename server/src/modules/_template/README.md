# Hướng dẫn tạo module máy chủ mới

1. Copy thư mục `_template/` (gồm `schema.ts`, `service.ts`, `routes.ts`) sang đúng thư mục chức năng đã tạo sẵn trong `server/src/modules/` (ví dụ `p5-booking/`).
2. Không sửa file trong `_template/` và không đăng ký `_template` vào `app.ts`.
3. `schema.ts`: khai báo Zod cho `params`, `query`, `body` với thông báo lỗi tiếng Việt.
4. `routes.ts`: gắn `requireAuth`, `requireRole(...)`, `validate(...)`; handler chỉ gọi hàm trong `service.ts` và trả JSON (Express 5 tự đẩy lỗi `async` vào `errorHandler`).
5. `service.ts`: viết nghiệp vụ + Prisma, ném `new AppError('MÃ_LỖI')` khi sai nghiệp vụ, dùng `paginate()` khi trả danh sách phân trang.
6. Luôn dùng hằng số từ `config/rules.ts`, ngày giờ từ `lib/time.ts` (`toDbDate`/`fromDbDate`), và hàm dùng chung (`toAppointmentDto`, `createNotification`, `sendEmail`, `toSummary`, `isDoctorsPatient`).
7. Mở `server/src/app.ts`, bỏ comment đúng 2 dòng (import và `app.use`) của module mình theo đúng tiền tố `/api`, `/api/me` hoặc `/api/doctor`. Nhiều module dùng chung tiền tố `/api/appointments` và `/api/doctor/appointments`; mỗi module chỉ khai báo đúng đường dẫn đầy đủ của mình (vd `'/:id/pay'`), không dùng route bắt tất cả.
8. Không tự sửa dòng đăng ký của module khác để tránh xung đột khi gộp PR.
9. Viết test API trong file `<tên-thư-mục>.api.test.ts` đặt trong thư mục module (ví dụ `p5-booking/p5-booking.api.test.ts`), theo hướng dẫn ở `docs/testing.md`.
10. Chạy `npm run lint`, `npm run typecheck`, `npm run build`, `npm test` và kiểm tra trực tiếp bằng tài khoản demo trước khi mở PR.
11. Đối chiếu kỹ đường dẫn, tên trường và mã lỗi với wiki "Danh sách API" trước khi đẩy code.

# Dữ liệu giả tạm (`client/src/api/mocks`)

Cơ chế mock cho phép người làm giao diện phát triển màn hình khi API phía máy chủ chưa xong. **Mặc định TẮT.**

## Cách bật trên máy cá nhân

1. Tạo file `client/.env.local` (file này nằm trong `.gitignore`, không được commit):
   ```env
   VITE_USE_MOCKS=true
   ```
2. Khởi động lại `npm run dev`. Khi một API khớp route trong `index.ts`, `apiClient` sẽ trả dữ liệu giả đúng kiểu trong `client/src/api/types.ts`. Các API chưa đăng ký mock vẫn gọi máy chủ thật.

## Cách thêm mock cho API mới

1. Tạo file riêng `<ten-api>.mock.ts` (ví dụ `notifications.mock.ts`), khai báo dữ liệu giả gắn chặt kiểu từ `../types`.
2. Đăng ký nhánh khớp `method` + `pathname` trong `index.ts`.
3. Khi API máy chủ đã gộp vào `main`, tắt `VITE_USE_MOCKS` (hoặc xóa `client/.env.local`) để kiểm tra với dữ liệu thật trước khi mở PR.

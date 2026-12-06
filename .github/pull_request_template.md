<!-- Tiêu đề PR (tiếng Anh, theo mẫu commit):
     <loại>(<phạm vi>): <mô tả> [<mã Jira>]
     Ví dụ: feat(booking): add booking by date [SE-34] -->

## Ticket Jira (SE-xx)

SE-

## Đã làm

<!-- Liệt kê ngắn gọn các thay đổi. Nếu có sửa file dùng chung (rules.ts, types.ts, app.ts, schema.prisma), ghi rõ ở đây. -->

-

## Cách thử

<!-- Ghi các bước để người duyệt chạy thử trực tiếp trên máy (tài khoản demo, đường dẫn, thao tác kiểm tra). -->

1.

## Checklist

- [ ] Đúng Danh sách API (đường dẫn, tên trường, enum, mã lỗi)
- [ ] Đúng khung Figma ở 1440 px và 1280 px (nếu là giao diện)
- [ ] Đã chạy `npm run lint`, `npm run typecheck`, `npm run build`, `npm test` không lỗi
- [ ] Đã viết test cho phần mình làm (test API cho máy chủ, test giao diện cho trang) theo `docs/testing.md`
- [ ] Không commit `.env` hay file bí mật
- [ ] Đã bỏ comment dòng đăng ký router trong `server/src/app.ts` đúng tiền tố (nếu là máy chủ)
- [ ] Đã ghi rõ nếu có sửa file dùng chung (`rules.ts`, `types.ts`, `app.ts`, `schema.prisma`)

<!-- Chưa xong mà cần góp ý sớm: mở Draft và ghi rõ phần còn thiếu ở đây. -->

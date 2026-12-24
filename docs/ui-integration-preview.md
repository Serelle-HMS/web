# UI integration preview (Doctor + Patient)

Bản Draft để nhóm review UI local, chưa phải bản merge production. Chưa có Jira subtask tích hợp toàn luồng; cần nhóm trưởng chốt ticket và tách phạm vi trước khi merge. Các PR #83, #84, #85 vẫn độc lập; Draft bao gồm commit đã có để xem tất cả thay đổi trên cùng bản.

## Chạy thử (PowerShell, tại thư mục web)

```powershell
$env:VITE_UI_PREVIEW = 'true'
npm run dev -w client -- --host 127.0.0.1
```

Dùng **chỉ** dữ liệu minh họa: tài khoản `bacsi@serelle.test` hoặc `benhnhan@serelle.test`, mật khẩu demo `demo123`. Không nhập thông tin thật của bệnh nhân. Logout để đổi vai trò. Tắt preview bằng cách bỏ biến môi trường và khởi động lại Vite. Bản build production không kích hoạt được flag.

- Bác sĩ: sidebar, lịch hẹn/ngày, lịch tuần, hồ sơ bác sĩ, danh sách và hồ sơ bệnh nhân, đơn thuốc, cận lâm sàng, nhập kết quả, tờ khai trước khám, quản lý phiên bản, yêu cầu hiệu chỉnh.
- Bệnh nhân: cập nhật form đặt khám, tổng quan, hồ sơ, tờ khai chuẩn bị, lịch hẹn, kết quả và yêu cầu hiệu chỉnh/so sánh phiên bản, thông báo. Dropdown/datepicker đồng bộ. Bản in an toàn từ #83 được giữ nguyên.
- Chế độ preview dùng mock riêng, không gọi HTTP API thật, không gửi email, không ghi hồ sơ hay đặt khám thật; lưu nháp tờ khai trong sessionStorage của tab preview. Mã phiên bản/hiệu chỉnh, tờ khai, upload và payload prototype chưa là hợp đồng máy chủ. Các API thật, phân quyền, các route Admin giữ nguyên khi preview tắt.
- Wiki: SE-46, 48, 50, 66, 68, 70, 80, 82, 84, các ticket UI bệnh nhân hiện hữu; MR/tờ khai cần ticket mới, kiểm tra hợp đồng API và team review. D3/D4/D5/D5b/D6a có phạm vi chồng các PR của team. Không merge nguyên Draft trước khi chốt.

Preview giữ lại cách đồng bộ state của prototype local để review hình ảnh/tương tác. Các màn preview phải được refactor, test tích hợp và đối chiếu nghiệp vụ trước khi bật trong production.

- Phiên đăng nhập demo được ghi bằng token vai trò giả trong sessionStorage của tab, giữ khi F5; đăng xuất vẫn có hiệu lực. Từ chối yêu cầu hiệu chỉnh trống sẽ hiện lỗi ngay dưới form.

## Bổ sung Admin (PR nối tiếp #86)

Cùng chạy bằng VITE_UI_PREVIEW=true (chỉ Vite DEV). Tài khoản demo:

- admin@serelle.test / demo123
- bacsi@serelle.test / demo123
- benhnhan@serelle.test / demo123

A1–A7: tổng quan; lịch đặt khám chỉ xem; quản lý tài khoản bệnh nhân;
chuyên khoa và giá; bác sĩ/nhận khám; thanh toán chỉ xem; nhật ký metadata.
Gói khám, quản trị bài viết và audit phiên bản/hiệu chỉnh là UI đề xuất ngoài
phạm vi Wiki gốc. Các thao tác dùng dữ liệu giả trong mock riêng; không gọi
server. Tài khoản bác sĩ demo mới tạo tồn tại trong phiên chạy mock; tải lại
có thể reset dữ liệu. Đăng nhập chỉ dùng tài khoản giả. Không nhập thông tin
bệnh nhân thật hoặc mật khẩu thật. Backend/API thật và quyền production không
đổi; người phụ trách tích hợp API cần đối chiếu Wiki và hợp đồng hiện hành.

PR Admin review dựa trên nhánh #86 để tránh trùng diff; không merge độc lập
vào main trước khi team thống nhất hướng tích hợp cả hai PR.

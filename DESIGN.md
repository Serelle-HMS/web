# SERELLE Design System

## Khách và bệnh nhân

Dùng Lexend, có Plus Jakarta Sans làm fallback. Token trong `client/src/index.css` được đặt ở `.site-shell`. Nút chính và tiêu đề dùng tím chàm `#2f265f` (chữ trên nút màu trắng), trạng thái hover dùng `#473a86`, điểm nhấn dùng tím `#6e56cf`, nền nhạt dùng `#ebe4ff` và `#f4f0fe`. Mực, nền, viền và màu trạng thái lấy từ token theo vai trò. Cổng bác sĩ và admin giữ layout, font và palette của main.

Header và footer dùng chung cho khách và bệnh nhân. Năm mục điều hướng là Chuyên khoa, Đội ngũ bác sĩ, Hướng dẫn, Gói khám và Góc sức khỏe. Menu bệnh nhân gồm Tổng quan, Hồ sơ cá nhân, Lịch hẹn, Kết quả & đơn thuốc và Đăng xuất. Footer dẫn đến Về chúng tôi.

Trang chủ giữ hero hai bàn tay Rive và poster khi cần, kèm phần đặt lịch bên dưới. Trang danh mục dùng banner ảnh và khoảng lề responsive. Kiểm tra bố cục desktop 1440 px và 1280 px, mobile 390 px, focus, bàn phím, menu đóng/mở, loading và lỗi.

## Đặt khám

`/dat-lich/chuyen-khoa` và `/dat-lich/bac-si` dùng cùng form. `packageId` là slug gói. `specialtyId` và `doctorId` giúp chọn sẵn thông tin từ danh mục. Giá khám chuyên khoa và trạng thái phiếu lấy từ API. Hồ sơ công khai của bác sĩ hiện số năm công tác, chứng chỉ và kinh nghiệm theo dữ liệu hiển thị preview.

Catalog gói có dữ liệu client dự phòng khi API catalog chưa có. Nghiệp vụ đặt gói còn phụ thuộc hợp đồng backend, nên form preview không gửi lịch gói vào API đặt khám chuyên khoa khi mock tắt. Chuẩn bị trước khám tại `/phieu-kham/:id/chuan-bi` giữ sáu bước. Lưu nháp trên thiết bị chỉ bật trong chế độ mock. Tệp hiện lưu tên trong preview, phần tải lên và gửi bác sĩ còn chờ backend.

Ảnh và dữ liệu mẫu được ghi nguồn trong [care-photos.md](docs/care-photos.md). Hình ảnh minh họa và chứng chỉ mẫu cần được đối chiếu trước khi sử dụng cho hồ sơ chính thức.

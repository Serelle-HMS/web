# Giữ chỗ, trạng thái lượt khám và gửi email

## SE-117 · Trạng thái lượt khám

- Phiếu thanh toán thành công bắt đầu ở `WAITING`. Bác sĩ phụ trách có thể tiếp nhận (`ARRIVED`), bắt đầu khám (`IN_PROGRESS`) hoặc đánh dấu vắng mặt (`NO_SHOW`).
- Từ `ARRIVED` chỉ được bắt đầu khám. D4 chỉ đổi trạng thái lượt trong ngày hiện tại theo giờ Việt Nam. Gửi lại trạng thái hiện tại là thao tác lặp an toàn.
- Từ `IN_PROGRESS`, lưu kết luận hợp lệ qua D5 để chuyển sang `COMPLETED`. Bác sĩ phụ trách có thể sửa kết quả đã hoàn tất. D4 không cho đảo ngược trạng thái đã kết thúc.
- Bệnh nhân hủy phiếu chờ thanh toán còn hạn hoặc phiếu đã thanh toán đang `WAITING`. Phiếu đã thanh toán được hoàn tiền mô phỏng trong cùng giao dịch hủy.

## SE-118 · Hạn giữ chỗ

Phiếu mới giữ chỗ 15 phút, tính từ thời điểm tạo. Mốc `holdExpiresAt` của phiếu cũ được bổ sung từ `createdAt`. Tại mốc này, phiếu hết hạn và chỗ mở lại ngay trong truy vấn sức chứa. Tác vụ mỗi phút ghi `EXPIRED` vào cơ sở dữ liệu. Đường dẫn thanh toán trả HTTP 409 `HOLD_EXPIRED`. Mỗi phiếu có tối đa một giao dịch.

## SE-120 · Gửi email nhắc

`POST /api/appointments/:id/send-reminder` trả HTTP 200 với `status` là `sent`, `already_sent` hoặc `failed`. Một yêu cầu cạnh tranh đang được xử lý trả HTTP 202 và `sending`. `sent` chỉ xác nhận máy chủ thư đã tiếp nhận. Nếu gửi lỗi, lần bấm sau có thể thử lại. Nút gửi và tác vụ tự động dùng chung dấu vết gửi theo phiếu và ngày khám.

## SE-126 · Chỉ số Tổng quan

Chỉ số đã từng thanh toán đếm một lần cho mỗi phiếu có giao dịch theo ngày khám, kể cả giao dịch đã hoàn. Phiếu hết hạn hoặc hủy trước khi thanh toán chưa có giao dịch nên không được cộng. Sức chứa dùng số bác sĩ đang nhận lịch, có tài khoản hoạt động và thuộc chuyên khoa đang hoạt động, nhân với số khung, số ngày làm việc trong kỳ và sức chứa mỗi khung. So sánh kỳ trước dùng số bác sĩ đang nhận lịch tại thời điểm xem vì hệ thống chưa lưu lịch sử cờ nhận khám.

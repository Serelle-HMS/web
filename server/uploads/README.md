# Thư mục lưu ảnh kết quả khám (`server/uploads`)

**KHÔNG mở thư mục này dưới dạng static** (`express.static`) trong `server/src/app.ts`.

Theo Danh sách API (mục 5.9 và P13):

- Ảnh kết quả khám chứa thông tin y tế cá nhân, chỉ được phục vụ qua endpoint có xác thực và kiểm tra quyền:
  `GET /api/files/exam-images/:imageId`
- Chỉ cho phép truy cập khi người dùng đã đăng nhập và thuộc một trong hai trường hợp:
  1. Là chính bệnh nhân của lượt khám đó.
  2. Là bác sĩ có bệnh nhân đó theo mục 5.34 (kiểm tra bằng `isDoctorsPatient(doctorId, patientId)` trong `server/src/lib/access.ts`), bao gồm cả ảnh do bác sĩ khác tải lên theo ngoại lệ mục 2.
- Mọi trường hợp khác phải trả về mã lỗi `403 FORBIDDEN`.
- Giới hạn tải lên: chỉ nhận tệp `image/jpeg` (`.jpg`/`.jpeg`), tối đa `5 MB` mỗi ảnh và tối đa `10` ảnh mỗi lượt khám (dùng hằng số trong `server/src/config/rules.ts`).

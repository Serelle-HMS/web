# Dữ liệu hành chính (`server/src/data`)

## `provinces.ts`

Export `PROVINCES: { code: string; name: string }[]` gồm **34 đơn vị hành chính cấp tỉnh** của Việt Nam sau sắp xếp năm 2025 (gồm **6 thành phố trực thuộc trung ương** và **28 tỉnh**). Được lưu dạng module TypeScript để `tsc` biên dịch thẳng sang `dist/data/provinces.js` và đọc trực tiếp khi chạy `node dist/...`.

### Nguồn chính thức

1. **Nghị quyết số 202/2025/QH15** ngày 12/06/2025 của Quốc hội khóa XV về việc sắp xếp đơn vị hành chính cấp tỉnh (11 tỉnh, thành phố giữ nguyên; 23 tỉnh, thành phố hình thành sau sắp xếp; bộ máy mới hoạt động từ ngày 01/07/2025).
2. **Quyết định số 19/2025/QĐ-TTg** ngày 30/06/2025 của Thủ tướng Chính phủ ban hành Bảng danh mục và mã số các đơn vị hành chính Việt Nam (Phụ lục I — mã số 02 chữ số cấp tỉnh, có hiệu lực từ ngày 01/07/2025), đối chiếu qua Cổng Thông tin điện tử Chính phủ (`chinhphu.vn`) và Cục Thống kê (`nso.gov.vn`).

### Cách sử dụng

- Import trực tiếp: `import { PROVINCES } from '../../data/provinces.js';`
- Dùng chung cho API công khai `GET /api/locations/provinces` (ticket **SE-33**, Thịnh) và tra cứu `provinceName` theo `provinceCode` trong hồ sơ bệnh nhân (P2) và địa chỉ 3 cấp ở hồ sơ phía bác sĩ (D6).
- Không sửa mã `code` tự phát; mọi bản ghi `Patient.provinceCode` (ví dụ `"79"` — Thành phố Hồ Chí Minh) phải khớp đúng mã trong danh sách này.

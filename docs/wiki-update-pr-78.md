# Bản thảo cập nhật Wiki SERELLE

Đối chiếu [PR #78](https://github.com/Serelle-HMS/web/pull/78) với Wiki tại `3cbbb20`. Mỗi mục ghi trang cần cập nhật, vị trí trong trang và đoạn Markdown có thể đưa lên Wiki sau khi review. Những chức năng ở chế độ preview chỉ chuyển thành hợp đồng phát hành khi backend tương ứng đã qua kiểm thử.

## Các trang cần mở

| Trang Wiki                                                                                        | Vị trí cập nhật                                                         |
| ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| [Thiết kế giao diện](https://github.com/Serelle-HMS/info/wiki/Thiet-ke-giao-dien)                 | Mục 1–6 và 10. Token, font, điều hướng và chi tiết công khai.           |
| [Trang chủ động](https://github.com/Serelle-HMS/info/wiki/Trang-chu-dong)                         | Mục 7, 9 và 10. CTA, route và kiểm thử Rive.                            |
| [Danh sách chức năng](https://github.com/Serelle-HMS/info/wiki/Danh-sach-chuc-nang)               | Trang công khai, P1/P2, P5–P10 và P18.                                  |
| [Danh sách API](https://github.com/Serelle-HMS/info/wiki/Danh-sach-API)                           | Ghi chú sau mục 6. Hợp đồng đang dùng và các phần còn ở chế độ preview. |
| [Bản đồ công việc](https://github.com/Serelle-HMS/info/wiki/Ban-do-cong-viec)                     | Khối phụ thuộc tích hợp khách và bệnh nhân.                             |
| [Hướng dẫn chạy dự án](https://github.com/Serelle-HMS/info/wiki/Huong-dan-chay-du-an)             | Mục 6–9. Chế độ mock, API đăng nhập và kiểm tra môi trường.             |
| [Quy ước mã nguồn](https://github.com/Serelle-HMS/info/wiki/Quy-uoc-ma-nguon)                     | Mục 6.2–6.5 và 7. Component, query key, dữ liệu preview và tài liệu.    |
| [Kiến trúc và cấu trúc repo](https://github.com/Serelle-HMS/info/wiki/Kien-truc-va-cau-truc-repo) | Phần kiến trúc. Shell theo vai trò và quyền truy cập.                   |
| [Home](https://github.com/Serelle-HMS/info/wiki/Home) và `_Sidebar`                               | Liên kết mục lục nếu nhóm muốn hiển thị các mục mới.                    |

## Thiết kế giao diện · Thêm ghi chú phiên bản khách và bệnh nhân ở mục 1, cập nhật mục 2–6 và 10

> **Giao diện khách và bệnh nhân — bản tích hợp.** Token tham chiếu nằm trong `client/src/index.css`. Primary `#007889`, heading/link `#07556b`. Font UI là Lexend với Plus Jakarta Sans làm fallback. Đối chiếu `DESIGN.md` với token thực tế khi cập nhật tài liệu. Phần chữ trong Rive là tài sản riêng của hero. Bộ token và font của cổng admin tiếp tục được mô tả ở mục 11.
>
> Header dùng chung giữa khách và bệnh nhân. Năm mục công khai gồm Chuyên khoa, Đội ngũ bác sĩ, Hướng dẫn, Gói khám và Góc sức khỏe. Bệnh nhân có chuông thông báo và menu gồm Tổng quan, Hồ sơ cá nhân, Lịch hẹn, Kết quả & đơn thuốc, Đăng xuất. Footer dẫn đến Về chúng tôi. Kiểm thử desktop 1440/1280 px, mobile 390 px, menu bàn phím, trạng thái focus và nội dung dài.
>
> Chi tiết bác sĩ công khai hiển thị số năm công tác, chứng chỉ và kinh nghiệm làm việc. Giá áp dụng ở khâu đặt khám/xác nhận theo P7. Số năm, chứng chỉ và kinh nghiệm trong preview cần được đối chiếu nguồn trước khi công khai như dữ liệu đã xác minh. Chi tiết gói dùng hero tràn ngang và phần thông tin gói. Danh sách lịch hẹn dùng bộ lọc theo trạng thái.

## Trang chủ động · Bổ sung mục 7, 9 và 10

> Hero hai bàn tay giữ nguyên artboard, state machine và tài sản Rive. CTA đặt khám dưới hero dẫn vào form chung. Các liên kết dẫn đến `/dat-lich/chuyen-khoa`, `/huong-dan-dat-lich`, `/chuyen-khoa`, `/doi-ngu-bac-si`, `/goi-kham` và `/bai-viet`. Footer mở `/ve-chung-toi`. Giữ thông số Rive hiện hành. Typography HTML đi theo token của shell. Kiểm tra 1440/1280 px, mobile và reduced motion sau khi hòa hợp với main.

## Danh sách chức năng · Trang công khai, P1/P2, P5–P10 và P18

> **Trang công khai.** Chuyên khoa `/chuyen-khoa`, `/chuyen-khoa/:slug`. Đội ngũ và chi tiết bác sĩ `/doi-ngu-bac-si`, `/doi-ngu-bac-si/:specialtyId/:doctorId`. Gói khám `/goi-kham`, `/goi-kham/:slug`. Về chúng tôi `/ve-chung-toi`. Góc sức khỏe `/bai-viet`, `/bai-viet/:slug`. Hướng dẫn `/huong-dan-dat-lich`.
>
> **Bệnh nhân.** Khi cần đăng nhập từ một điểm đặt khám, luồng quay lại điểm vào và query hợp lệ. Khi vào trực tiếp, màn mặc định của bệnh nhân là `/tong-quan` trong preview. Hồ sơ tại `/ho-so`, lịch hẹn tại `/lich-hen`, kết quả/đơn thuốc tại `/ket-qua-kham`. Hồ sơ dị ứng cho chọn nhóm tác nhân và mức độ. Dữ liệu legacy dùng `allergyStatus` và `allergyNote`.
>
> **Đặt khám.** `/dat-lich/chuyen-khoa` và `/dat-lich/bac-si` mở cùng form. Điểm vào có thể truyền `specialtyId` hoặc `doctorId`; mode gói nhận `packageId` dạng slug. Bệnh nhân xác thực để tạo phiếu. Hồ sơ tự điền nếu đủ. Giữ nghiệp vụ BHYT không đổi giá, server chốt giá khám, slot theo capacity và điều kiện trạng thái như Danh sách API. Trong preview, mode gói ẩn chọn khoa/bác sĩ; hợp đồng đặt gói đang chờ thiết kế backend. Danh mục và giá hiển thị của gói chưa tạo một phiếu gói tương ứng.
>
> **Phiếu và chuẩn bị.** P8 “Để sau” về `/lich-hen`. Phiếu tại `/phieu-kham/:id`. Dùng `?view=detail` để xem chi tiết. `/phieu-kham/:id/chuan-bi` mở cho bệnh nhân có phiếu phù hợp sau thanh toán. Sáu bước gồm Liên hệ khẩn cấp, Tình trạng hiện tại, Tiền sử bệnh, Dị ứng, Thuốc đang sử dụng và Tài liệu y tế. Khi bật mock, preview giữ nháp trên thiết bị theo tài khoản và phiếu, cùng danh sách tên/loại tệp. Khi tắt mock, preview không ghi nháp y tế vào trình duyệt. Hồ sơ gửi bác sĩ, đồng bộ thiết bị và upload thực thuộc giai đoạn backend.
>
> **Góc sức khỏe.** Bản preview dùng 12 bài catalog. P18 dùng slug ổn định cho list/detail. Gắn nhãn nguồn nội dung và trạng thái phê duyệt trước khi công khai. Khi API SE-65 sẵn sàng, UI lấy danh sách/chi tiết qua hợp đồng P18 đã công bố.

## Danh sách API · Bổ sung chú thích trạng thái preview sau mục 6 và tài liệu thiết kế mới

> **API dùng lại:** Auth, `GET/PUT /api/me/profile`, locations, specialty/doctor/slots, `POST /api/appointments`, lịch hẹn, thanh toán mô phỏng, phiếu, hủy, hóa đơn, kết quả khám và thông báo đã có hợp đồng. Đối chiếu router `main` khi kiểm thử với mock tắt.
>
> **API preview:** Client gọi `GET /api/health-packages` và dùng fixture catalog khi API trả 404. PR #78 không thêm endpoint hay migration catalog vào server. Khi tắt mock, form không gửi lịch gói qua API đặt khám chuyên khoa. `POST /api/appointments` hiện dùng doctorId/ngày/giờ/hasInsurance và tính giá theo chuyên khoa. Gói khám, dữ liệu chuẩn bị và upload chưa nằm trong contract phát hành.
>
> **Thiết kế chờ duyệt:** Gói có availability/capacity riêng, định danh gói và giá chụp tại thời điểm đặt. Hồ sơ chuẩn bị có trạng thái nháp/đã gửi, phiên bản, tài liệu riêng tư và kiểm tra quyền trên từng phiếu. Dị ứng chi tiết bổ sung từ hợp đồng P2 tương thích ngược. Article dùng bảng hiện hữu, backend SE-65 quản lý xuất bản. Đăng ký đường dẫn, error codes, schema và tiêu chí kiểm thử sau khi nhóm chốt ticket.

## Bản đồ công việc · Thêm khối phụ thuộc tích hợp

> **Tích hợp khách/bệnh nhân** liên kết SE-74, SE-36, SE-38, SE-40, SE-42, SE-44, SE-52, SE-58, SE-64. API tái sử dụng gồm SE-33/37/39/41/43/45/53/59 và router đã merge tương ứng. Tách các subtask mới cho đặt gói, intake/upload, dị ứng cấu trúc và dữ liệu bác sĩ xác minh. Duy trì SE-65 cho API Góc sức khỏe. Seed 30 mẫu của PR #48 và hồ sơ Tâm Anh tham chiếu là hai bộ dữ liệu khác nhau. Gắn nguồn, tránh dùng ảnh của người khác dưới tên bác sĩ mẫu nếu chưa được xác nhận.

## Hướng dẫn chạy dự án · Mục 6–9

> Chuẩn kiểm thử dùng Node 26 và DB test riêng. Frontend preview có thể bật `VITE_USE_MOCKS=true` cho các endpoint được mô phỏng. Đăng nhập vẫn cần API nếu endpoint auth không có mock. Để đối chiếu hành vi phát hành, tắt mock và khởi động API của cùng repository/version, chạy migration trên database dev riêng và kiểm hợp đồng. Khi UI lên mà đăng nhập báo 500, kiểm tra `GET /api/health` qua cổng frontend và đích proxy API trước. Giữ cấu hình DB và mật khẩu bên ngoài commit. Seed lớn SE-98 chạy theo lệnh và quy trình riêng trên môi trường demo.

## Quy ước mã nguồn · Mục 6.2–6.5 và 7

> Component giao diện tái sử dụng `CareBanner`, `BookingDatePicker`, `BookingSelect`, `BookingSummary` và các token trong `index.css`. Mô tả query keys chuẩn cho khoa/bác sĩ/slot, catalog và preparation. Catalog cục bộ dùng cho preview, ghi nguồn dữ liệu và ảnh. Intake phát hành dùng store phía server theo quyền phiếu, tệp upload dùng định danh server và kiểm quyền trước khi đọc. Các thay đổi không được kích hoạt mock cho bản chạy thực.

## Kiến trúc và cấu trúc repo · Bổ sung dưới phần kiến trúc

> Cổng khách/bệnh nhân dùng shell chung, cổng bác sĩ và admin có layout theo role. Route Guard chỉ điều phối điều hướng, backend thực thi quyền trên tài nguyên. Catalog công khai và dữ liệu hồ sơ bệnh nhân đi qua module/DTO riêng. Route App và app.ts là điểm tích hợp, PR chạm hai file này cần kiểm tra chức năng của cả ba role.

## Home và _Sidebar · Link tài liệu, nếu team muốn đưa vào mục lục

> Thêm liên kết “Luồng đặt khám và cổng bệnh nhân” đến mục tương ứng của Danh sách chức năng, và “Hợp đồng backend và phần preview” đến ghi chú ở Danh sách API.

## Các trang đã rà và chưa cần thay đổi quy tắc

Mục tiêu và phạm vi chỉ bổ sung một đoạn khi gói/chuẩn bị được duyệt vào release. Quy ước Git, Quy ước API, Quy trình Scrum và Thành viên/vai trò tiếp tục áp dụng. Thay scope một PR lớn cần ghi nhận ticket tích hợp và reviewer, không sửa quy tắc chung từ bản thảo này.

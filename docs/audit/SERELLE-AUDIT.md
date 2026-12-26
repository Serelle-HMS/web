# SERELLE — Báo cáo audit sản phẩm, nghiệp vụ và kỹ thuật

**Ngày kiểm tra:** 25/12/2026  
**Mục tiêu:** Kiểm tra bản đồ án quản lý hồ sơ khám bệnh điện tử, ưu tiên luồng xuyên vai trò từ đặt khám đến khi bệnh nhân nhận kết quả.  
**Bản đối chiếu chính:** `origin/main` tại `099238427fef714d5264a37dbe1fbbb4d82361d1`.

## 1. Tổng quan hiện trạng

SERELLE có backend cho cả bệnh nhân, bác sĩ và quản trị viên. Các màn khách, đặt khám và cổng quản trị đã có đường dẫn riêng. Điểm thiếu lớn nhất trên `main` là đoạn **bác sĩ tiếp nhận → nhập kết quả và đơn thuốc → bệnh nhân nhận kết quả mới**. Năm route bác sĩ vẫn render `PlaceholderPage` dù các nhóm API tương ứng đã mount. Với bản trình diễn đồ án, việc xem được kết quả đã seed và việc bác sĩ tạo một kết quả mới là hai mức hoàn thiện khác nhau.

Hai điểm cần quyết định sớm là cơ chế quên mật khẩu demo còn ở backend và phạm vi các CTA đang xuất hiện cho gói khám và tờ khai trước khám. Bản tích hợp demo ba vai trò có thể dùng để duyệt tương tác. Dữ liệu hóa đơn, lịch và hồ sơ mẫu trong preview không chứng minh việc lưu hoặc phân quyền trên PostgreSQL.

### Git và các phiên bản được rà

| Bản | Vai trò trong audit |
| --- | --- |
| Workspace `web`, `feature/SE-74-home-ui` tại `c175deef2b45c333c84e20b81f069d8b43ff901d` | Fetch từ `https://github.com/Serelle-HMS/web.git` thành công. Local và upstream có chênh lệch commit **0/0**. Checkout có **31 file sửa, 6 file xóa và 89 file untracked ngoài thư mục báo cáo**. Không có commit nào cần đồng bộ lên checkout này. |
| `origin/main` tại `0992384` | Bản sao riêng để kiểm tra UI và API thật, với các cờ mock tắt. Dùng Node 26.14.0, npm workspaces, React/Vite/TypeScript, TanStack Query, Express/Zod, Prisma/PostgreSQL. Hai migration chạy thành công. Seed gồm 6 chuyên khoa, 30 bác sĩ, 10 bệnh nhân, 10 bài viết và 14 lịch hẹn. |
| `origin/feature/SE-100-admin-ui-preview` tại `57e3179`, kế thừa `0ec0848` | Đối chiếu nhánh tích hợp ba vai trò theo `docs/ui-integration-preview.md`. `VITE_UI_PREVIEW` chỉ bật trong Vite DEV, dùng mock riêng. |
| Wiki `3cbbb20` | Phạm vi chính thức 32 chức năng. Có khách, PATIENT, DOCTOR, ADMIN. Lễ tân nằm ngoài mô hình vai trò đã duyệt. Wiki đặt chuẩn desktop từ 1280 px. Tablet và mobile được rà thêm theo yêu cầu đợt audit này. |

Các điểm đọc chính gồm `client/src/routes.tsx`, `client/src/App.tsx`, layout và page theo vai trò, API client và mocks, `server/src/app.ts`, router/schema/service theo module, middleware phiên/quyền, Prisma schema, migrations, seed, bộ test, `DESIGN.md` và `docs/wiki-update-pr-78.md`. Thiết kế hiện hành gồm typography và color tokens của từng cổng, Rive/3D và asset thương hiệu. Các đề xuất bên dưới giữ nguyên hệ thống này.

Nguồn nghiệp vụ: [Mục tiêu và phạm vi](https://github.com/Serelle-HMS/info/wiki/Muc-tieu-va-pham-vi) · [Danh sách chức năng](https://github.com/Serelle-HMS/info/wiki/Danh-sach-chuc-nang) · [Danh sách API](https://github.com/Serelle-HMS/info/wiki/Danh-sach-API) · [Thiết kế giao diện](https://github.com/Serelle-HMS/info/wiki/Thiet-ke-giao-dien) · [PR #78](https://github.com/Serelle-HMS/web/pull/78).

### Cách đọc kết quả

- **Hoàn chỉnh** — Có UI và backend hoặc chức năng được thiết kế tĩnh, và hành vi chính đã được đối chiếu. Các thao tác nhánh có thể chưa được kiểm riêng.
- **Chưa hoàn chỉnh** — Có phần triển khai nhưng thiếu bước, có khác biệt nghiệp vụ, hoặc chưa nối đủ hai phía.
- **Chưa triển khai** — Thiếu giao diện dùng được hoặc thiếu cả đường đi trong phạm vi đang xét.
- **Mock** — Dữ liệu hoặc thao tác lấy từ fixture/prototype. Thanh toán mô phỏng ghi thật vào DB là nghiệp vụ hợp lệ của đồ án.
- **Chưa xác minh** — Có dấu vết trong source nhưng đợt này chưa chạy được kịch bản tương ứng.  Các nhãn **Trình duyệt**, **API**, **Source** trong phát hiện chỉ mức bằng chứng tương ứng.

## 2. Ma trận chức năng theo vai trò trên main

| Vai trò | Mã và chức năng | Trạng thái | Căn cứ và giới hạn |
| --- | --- | --- | --- |
| Khách | P0 — Trang chủ, hướng dẫn, chuyên khoa, bác sĩ | Chưa hoàn chỉnh | Có shell, danh mục và nội dung hướng dẫn. Copy và CTA còn mâu thuẫn với trạng thái gói khám, quy tắc vào lịch và số bước. F03, F06, F08. |
| Khách | P18 — Góc sức khỏe | Chưa hoàn chỉnh | List/detail tìm từ catalog client. API bài viết đã mount nhưng hai nguồn chưa nối. F05. |
| Chung | P1 — Đăng ký, đăng nhập, đăng xuất, quên mật khẩu | Chưa hoàn chỉnh | Một màn login cho ba role. Register dành cho bệnh nhân. UI quên mật khẩu chuyển sang email hỗ trợ, backend còn reset demo. F02. |
| Bệnh nhân | P2 — Tạo/sửa hồ sơ | Chưa xác minh thao tác lưu | Form và GET/PUT thật. Kiểm tra riêng luồng hồ sơ trống, validation và trở lại đúng booking. F06. |
| Bệnh nhân | P4 — Chọn ngày | Chưa hoàn chỉnh | Form tính tập ngày ở client, API slot kiểm ngày/giờ và API bác sĩ hỗ trợ lọc theo ngày. Form hiện hành chọn bác sĩ trước ngày. Cần thống nhất spec và cách lọc bác sĩ còn chỗ. F06. |
| Bệnh nhân | P5 — Chọn khoa, bác sĩ, khung giờ | Chưa hoàn chỉnh | API thật, form có loading/lỗi. Cần qua đầy đủ bước UI ở luồng hồ sơ mới và hồi phục khi slot hết chỗ. F06. |
| Bệnh nhân | P6 — BHYT | Chưa xác minh toàn luồng UI | API yêu cầu boolean, mặt xác nhận có lựa chọn. Cần xác minh cả hai nhánh và giữ giá. |
| Bệnh nhân | P7 — Giá khám | Chưa xác minh kịch bản đổi giá | Backend chốt snapshot giá; cần test Admin đổi giá rồi so phiếu cũ/mới qua UI. |
| Bệnh nhân | P8 — Thanh toán | Chưa hoàn chỉnh ở lựa chọn trả tại quầy | Đã tạo phiếu, thanh toán QR thành công qua UI/API. Chọn trả tại quầy chỉ đưa sang phiếu chờ. F12. Đối chiếu trạng thái chờ/đã thanh toán khi lỗi mạng và thao tác lại. |
| Bệnh nhân | P9 — Phiếu khám | Hoàn chỉnh nhánh API xem phiếu | API phiếu cũ và phiếu mới đều trả 200. UI mở đúng phiếu và hiển thị trạng thái của phiếu mới; chưa kiểm bản in bằng tay. Chuẩn bị trước khám là phần preview ngoài hợp đồng của P9. F04. |
| Bệnh nhân | P10 — Lịch hẹn | Hoàn chỉnh ở nhánh xem danh sách | Có bộ lọc, chỉ dẫn sang phiếu/thanh toán. |
| Bệnh nhân | P11 — Hủy lịch | Chưa xác minh kịch bản biên UI | Có UI xác nhận và API hủy. Cần đối chiếu điều kiện hủy, hoàn tiền và trả chỗ trên cùng phiếu. |
| Bệnh nhân | P12 — Thông báo và email | Chưa hoàn chỉnh | Có danh sách và read-all. UI đang mount chưa nối hết các affordance thông báo/nhắc như mô tả Wiki. SMTP thật chưa kiểm. F07. |
| Bệnh nhân | P13 — Kết quả khám | Chưa hoàn chỉnh xuyên vai trò | Có API và xem lịch sử seed. Chưa có đường ghi mới từ D5 trên UI main. F01. |
| Bệnh nhân | P15 — Nhắc uống thuốc | Chưa triển khai trên UI main | Có GET/POST/PATCH và gửi thử ở backend. Không tìm thấy thao tác tương ứng trong client route hiện hành. F07. |
| Bệnh nhân | P17 — Hóa đơn/PDF | Hoàn chỉnh nhánh đọc đã chạy | API hóa đơn JSON và PDF 200. Có modal và link tải trên UI; chưa kiểm nội dung trình in. |
| Bác sĩ | D1 — Hồ sơ bác sĩ | Hoàn chỉnh ở nhánh đọc | Màn hồ sơ đọc thông tin tài khoản theo role. |
| Bác sĩ | D2 — Lịch làm việc | Hoàn chỉnh ở nhánh đọc desktop | Lịch tuần. Đối chiếu thêm khả năng dùng trên màn hẹp. |
| Bác sĩ | D3 — Lịch hẹn hôm nay | Chưa triển khai trên UI main | Route đăng nhập mặc định là placeholder. API danh sách và chi tiết đã mount. F01. |
| Bác sĩ | D4 — Trạng thái lượt khám | Chưa triển khai trên UI main | Có PATCH và quy tắc chuyển trạng thái; UI dùng chung placeholder D3/D4. F01. |
| Bác sĩ | D5 — Nhập kết quả, đơn thuốc, ảnh | Chưa triển khai trên UI main | Có API đọc/ghi kết quả và upload ảnh. Route UI placeholder. F01. |
| Bác sĩ | D5b — Đơn thuốc đã kê | Chưa triển khai trên UI main | Có API danh sách, UI placeholder. F01. |
| Bác sĩ | D5c — Kết quả cận lâm sàng | Chưa triển khai trên UI main | Có API danh sách, UI placeholder. F01. |
| Bác sĩ | D6a — Danh sách bệnh nhân | Chưa triển khai trên UI main | Có API danh sách theo bác sĩ; thiếu điểm vào D6 từ danh sách. F01. |
| Bác sĩ | D6 — Hồ sơ bệnh nhân theo quyền | Chưa hoàn chỉnh | Trang chi tiết và API thật; đường vào từ D6a còn đứt. |
| Quản trị | A1 — Tổng quan phòng khám | Hoàn chỉnh ở nhánh đọc đã chạy | Các thẻ thống kê gọi API; seed nhỏ của audit không đại diện seed demo lớn. |
| Quản trị | A2 — Lịch đặt khám | Hoàn chỉnh ở nhánh đọc đã chạy | Xem, lọc và phân trang theo phạm vi chỉ đọc. |
| Quản trị | A3 — Tài khoản bệnh nhân | Chưa hoàn chỉnh ở cấu hình DB audit | Đọc danh sách pass; tìm tên tiếng Việt dạng chữ hoa fail trên DB collation C (F13). Chưa chạy khóa/mở qua UI với hai phiên. |
| Quản trị | A4 — Chuyên khoa và giá | Chưa xác minh toàn bộ đột biến | Có chỉnh giá/nhận khám. Cần kiểm xuyên cổng bệnh nhân và snapshot của phiếu cũ. |
| Quản trị | A5 — Tài khoản bác sĩ, nhận khám | Chưa hoàn chỉnh ở cấu hình DB audit | Đọc danh sách pass; tìm tên tiếng Việt dạng chữ hoa fail trên DB collation C (F13). Chưa chạy tạo/khóa/tạm ngưng qua UI. |
| Quản trị | A6 — Thanh toán | Hoàn chỉnh ở nhánh đọc đã chạy | Danh sách thanh toán/hoàn tiền chỉ đọc. Không có yêu cầu thêm thao tác hoàn tiền tay cho Admin. |
| Quản trị | A7 — Nhật ký hoạt động | Hoàn chỉnh ở nhánh đọc đã chạy | Nhật ký metadata, bộ lọc, có truy vấn chỉ dành cho Admin. Cần xác minh một sự kiện mới từ cùng luồng khám. |

| Mục ngoài 32 chức năng | Trạng thái trên main hoặc preview | Xử lý đề xuất |
| --- | --- | --- |
| Catalog và đặt gói khám | Catalog **mock** khi API 404. Đặt gói **chưa triển khai** khi tắt mock. | Chỉ trình bày thông tin hoặc giới hạn trong preview. F03. |
| Tờ khai, nháp, gửi bác sĩ, tài liệu đính kèm | Form/mô phỏng. Nháp và tên tệp chỉ ở môi trường mock. | Không đưa CTA lưu/gửi vào luồng thật trước khi có phạm vi và hợp đồng. F04. |
| Yêu cầu hiệu chỉnh, lịch sử phiên bản, quản trị gói/bài viết | **Mock** ở preview; nằm ngoài Wiki gốc. | Để nhóm quyết định riêng. Chưa đưa vào backlog hoàn thành đồ án. |

## 3. Phát hiện nghiệp vụ và kỹ thuật

### F01 · Bác sĩ dừng ở placeholder, hồ sơ khám mới không đi xuyên cổng — P0

**Vị trí:** `client/src/routes.tsx:333–378`, `client/src/pages/PlaceholderPage.tsx`, `client/src/pages/LoginPage.tsx`, `server/src/app.ts:75–83`, các module `d3-appointments`, `d4-visit-status`, `d5-exam-result`, `d5b-prescriptions`, `d5c-lab-results`, `d6a-patients`.

**Hiện trạng và cách tái hiện:** Đăng nhập vai trò bác sĩ; mở Lịch hẹn hôm nay, Đơn thuốc, Cận lâm sàng và Danh sách bệnh nhân. Route D5 cũng render placeholder. Ghép source route với router đã mount để xác định đây là thiếu tích hợp UI. Preview có giao diện dùng mock nên không dùng để kết luận DB đã lưu.

**Ảnh hưởng:** Bác sĩ không thể thực hiện các thao tác tạo hồ sơ khám trên giao diện vận hành. Bệnh nhân xem được kết quả đã seed. Kiểm tra thông thường qua API cô lập đã thực hiện thành công đổi trạng thái, ghi kết quả và đọc lại từ phía bệnh nhân, cả ba trả 200. Phần đứt nằm ở tích hợp UI, nên demo thao tác trên trình duyệt chưa thực hiện được tới cuối.

**Đề xuất và nghiệm thu:** Nối trước D3 → D4 → D5 → P13 bằng API hiện có. Với một phiếu seed đúng ngày và bác sĩ, mở chi tiết, chuyển các trạng thái hợp lệ, ghi kết quả/đơn thuốc, tải lại thấy dữ liệu đã lưu, và bệnh nhân của phiếu thấy kết quả hoàn tất. Nghiệm thu cả sai quyền, lỗi validation, lưu lặp, mạng lỗi và danh sách trống. Mở D6 từ D6a. Với D5b/D5c, dữ liệu mới xuất hiện trong danh sách đúng role và có thông điệp trống khi chưa có dữ liệu.

### F02 · Hợp đồng khôi phục mật khẩu demo vẫn được mount — P0 trước khi dùng ngoài demo

**Vị trí:** `server/src/modules/p1-auth/routes.ts:34`, `service.ts:88`, `server/src/lib/auth.ts:54–75`, `client/src/pages/ResetPasswordPage.tsx`, `client/src/contexts/AuthContext.tsx`.

**Hiện trạng:** Tuyến quên mật khẩu trên trình duyệt chỉ hiển thị liên hệ hỗ trợ. Rà source cho thấy backend giữ quy trình reset demo của Wiki, cập nhật mật khẩu bệnh nhân mà thiếu bằng chứng xác minh chủ tài khoản. Cookie có HttpOnly, SameSite Lax và Secure khi production. API logout dọn cookie, còn token có TTL 7 ngày và không thấy cơ chế thu hồi phiên theo phiên/tài khoản sau reset. Đây là kết quả rà thiết kế và source; audit chỉ chạy luồng đăng nhập/thoát và các kiểm tra phân quyền thông thường trên dữ liệu seed.

**Ảnh hưởng:** Luồng hỗ trợ trên UI và hành vi được mount phía server bất nhất. Nếu triển khai ngoài demo, tính bảo mật của hồ sơ phụ thuộc vào quy trình khôi phục mật khẩu và vô hiệu hóa phiên có hiệu lực.

**Đề xuất và nghiệm thu:** Mặc định môi trường thật chỉ cho phép một luồng khôi phục có xác minh hoặc quy trình hỗ trợ đã duyệt. Các kiểm thử phòng thủ xác nhận đổi mật khẩu yêu cầu bằng chứng hợp lệ, có hạn và dùng một lần nếu bật khôi phục trực tuyến. Phiên cũ bị thu hồi theo chính sách. Khóa tài khoản làm máy khách trở về màn login khi nhận phản hồi khóa, xóa cache hồ sơ và hiện lý do. Cập nhật Wiki theo luồng thực tế.

### F03 · Danh mục và CTA gói khám hiện trong luồng không thể đặt — P1

**Vị trí:** `client/src/pages/PackagesPage.tsx`, `PackageDetailPage.tsx`, `BookingFormPage.tsx:196`, `client/src/lib/health-packages.ts:20–28`, `server/src/app.ts`; bản thảo `docs/wiki-update-pr-78.md`.

**Bằng chứng:** Route catalog có fallback sang fixture khi backend trả 404. Form từ chối tạo phiếu gói khi mock tắt. UI vẫn đưa khách vào lựa chọn “Đặt gói khám sức khỏe”, kể cả từ Hướng dẫn. Việc xem catalog và khả năng đặt là hai thao tác có trạng thái khác nhau.

**Ảnh hưởng:** Người dùng có thể điền thông tin và tìm lịch rồi mới phát hiện hệ thống chưa hỗ trợ. Gói có nguy cơ bị hiểu là dịch vụ đã có thể đặt.

**Đề xuất và nghiệm thu:** Trong bản chạy thật, giữ trang giới thiệu nếu nhóm cần và đưa trạng thái “chưa hỗ trợ đặt trực tuyến” ngay cạnh CTA. Dẫn về đặt khám chuyên khoa. Khi mở URL mang `packageId`, người dùng thấy trạng thái và lối đi tiếp trước khi phải nhập dữ liệu. Luồng chuyên khoa và snapshot giá vẫn xử lý như hiện tại.

### F04 · Tờ khai trước khám thiếu điểm hoàn thành khi mock tắt — P1

**Vị trí:** `client/src/pages/BookingPreparationPage.tsx:120–205`, `TicketPage.tsx`, `BookingPaymentPages.tsx`, `server/prisma/schema.prisma`.

**Bằng chứng:** Form có sáu bước và có điều kiện theo phiếu. Source chỉ tạo khóa nháp cục bộ trong mock. Production thiếu hợp đồng lưu/gửi; mock giữ tên/loại tệp. Wiki chính thức chưa đưa tờ khai hay upload trước khám vào P9.

**Ảnh hưởng:** Bệnh nhân có thể dành thời gian nhập thông tin y tế và tưởng phòng khám đã nhận. Dữ liệu chuẩn bị mẫu có thể bị trình bày như hồ sơ dùng thật.

**Đề xuất và nghiệm thu:** Trên main, dùng hướng dẫn chuẩn bị ngắn từ phiếu hoặc ẩn CTA tạo tờ khai khỏi luồng phát hành. Qua URL trực tiếp, thông báo giới hạn xuất hiện trước nhập thông tin và có đường về phiếu/lịch hẹn. Không báo đã gửi khi chưa có xác nhận của server, và không lưu dữ liệu y tế trong trình duyệt ở bản vận hành.

### F05 · Góc sức khỏe dùng hai nguồn bài viết — P1

**Vị trí:** `client/src/pages/HealthArticlesPage.tsx:7–13,94–105,240–247`, `client/src/lib/healthArticlesCatalog.ts`, `server/src/modules/p18-articles/routes.ts:8–15`.

**Bằng chứng:** Bản `main` mount GET list/detail nhưng trang lọc và tìm slug trong `HEALTH_ARTICLES_CATALOG`; trang chủ lấy featured từ cùng file tĩnh. So sánh dữ liệu/slug từ API với link trên giao diện để thấy hai nguồn khác nhau có thể trôi độc lập.

**Ảnh hưởng:** Sửa nội dung/công bố ở backend có thể không đổi trang đang đọc. Link từ API và trang chi tiết có thể bất nhất.

**Đề xuất và nghiệm thu:** List, detail và featured dùng một hợp đồng P18. Một slug từ danh sách mở được sau reload. Bài chưa công bố và slug sai có trạng thái phù hợp. List hỗ trợ loading, rỗng, lỗi kèm thử lại. Dữ liệu fallback dùng cho preview theo cờ đã có.

### F06 · Điểm vào, thứ tự đặt khám và hồ sơ thiếu nhất quán — P1

**Vị trí:** `client/src/routes.tsx:204–226`, `BookingFormPage.tsx:59–254,475–720`, `useBookingProfileRedirect.ts`, `BookingGuidePage.tsx`, `LoginPage.tsx`; Wiki P0/P2/P4–P7 và bản thảo PR #78.

**Bằng chứng:** Trên main, khách mở được form có mục thông tin người khám, trường CCCD bị vô hiệu và CTA đăng nhập ở dưới. Form chọn bác sĩ trước rồi mới bật ngày. Wiki mô tả đăng nhập từ CTA, chọn **khoa → ngày → bác sĩ** và chỉ liệt kê bác sĩ còn lịch ngày đó. Tài liệu PR #78 ghi chủ ý có điểm vào theo bác sĩ; Wiki chưa được cập nhật tương ứng.

**Ảnh hưởng:** Người dùng có thể chọn một bác sĩ trước khi biết ngày nào có chỗ, hoặc phải đi qua nhiều phần để biết lúc nào cần login. Điều hướng quay lại dễ mất ngữ cảnh từ chuyên khoa/bác sĩ nếu session hoặc hồ sơ chưa hoàn tất.

**Đề xuất và nghiệm thu:** Chốt một quy tắc phát hành cùng nhóm. Luồng khoa giữ thứ tự theo Wiki hoặc có một spec đã duyệt cho thứ tự mới. Deep link từ bác sĩ giữ định danh hợp lệ và hiển thị ngày còn lịch. Nếu cần login hoặc khai hồ sơ, quay lại đúng luồng và giữ lựa chọn hợp lệ. Trường CCCD ngoài hợp đồng được bỏ khỏi form đặt. Với ngày quá hạn, cuối tuần, hết chỗ hoặc API lỗi, hiển thị lý do tại nhóm trường và hành động chọn lại. Giá/BHYT khớp với thông tin phiếu server trả về.

### F07 · Nhắc uống thuốc và hành động email chưa xuất hiện đủ ở UI đang mount — P1

**Vị trí:** `client/src/routes.tsx:292–297`, `client/src/pages/PatientBookingPages.tsx:275–336`, `client/src/pages/NotificationsPage.tsx`, `server/src/modules/p15-reminders/routes.ts`, `server/src/modules/p12-email/routes.ts`.

**Bằng chứng:** `/thong-bao` mount `PatientNotificationsPage` và read-all. Router nhắc thuốc có list, tạo, cập nhật và gửi thử, nhưng chưa thấy control tương ứng trong màn đang dùng. Một số UI/test tồn tại ở file trang khác, không đủ để kết luận điều hướng main dùng chúng.

**Ảnh hưởng:** Bệnh nhân đọc thông báo được nhưng khó hoàn thành hành động nhắc vốn đã nằm trong phạm vi P15. Nút gửi email test theo Wiki cũng cần được đối chiếu đúng màn sử dụng.

**Đề xuất và nghiệm thu:** Nối các hành động P15 vào màn đang mount hoặc vị trí từ kết quả/đơn thuốc đã định nghĩa. Người dùng tạo/sửa/tắt, tải lại thấy trạng thái lưu. Bài kiểm thử dùng outbox giả, kiểm đúng người nhận, không ghi nhận gửi thành công khi SMTP lỗi. Read-all và badge cập nhật nhất quán.

### F12 · “Thanh toán tại phòng khám” không được ghi nhận thành phương thức riêng — P1

**Vị trí:** `client/src/pages/BookingFormPage.tsx:63,191–219,410–424`, `client/src/pages/BookingPaymentPages.tsx` (phiếu chờ thanh toán), `server/src/modules/p8-payment/schema.ts`, `server/prisma/schema.prisma` (PaymentMethod).

**Đã xác minh trên Edge và API:** Đăng nhập bệnh nhân, chọn lịch hợp lệ và đồng ý chính sách, tiếp tục xác nhận và chọn **Thanh toán tại phòng khám**. UI hứa giữ lịch và trả tiền tại quầy. API tạo phiếu trả `201`, trạng thái `PENDING_PAYMENT`, phương thức thanh toán trống. Phiếu sau đó hiển thị “Chờ thanh toán” và “Thanh toán ngay”. Lần kiểm tiếp tục qua nút này, xác nhận QR mô phỏng thành công và API đọc lại trả `PAID` với phương thức `QR`. Backend hiện ghi phương thức QR/ví, còn chọn tại quầy chỉ đổi route sau tạo phiếu.

**Ảnh hưởng:** Người bệnh có thể tưởng đã có phương thức tại quầy được phòng khám ghi nhận. Phiếu tiếp tục nằm ở nhóm chờ thanh toán và giữ chỗ theo quy tắc P5, trong khi bác sĩ chỉ tiếp nhận được phiếu đủ điều kiện.

**Đề xuất và nghiệm thu:** Trong phạm vi Wiki đã duyệt, dùng lựa chọn QR/ví và “Thanh toán sau” trỏ về phiếu hẹn chờ. Đồng bộ tên, trạng thái và SLA giữ chỗ giữa xác nhận, phiếu và lịch hẹn. Chỉ mở nhánh thu tại quầy sau khi nhóm duyệt nghiệp vụ, vai trò thực hiện và cách ghi nhận giao dịch. Kiểm tạo phiếu, F5, thanh toán lại và hủy khi đang chờ.

### F13 · Tìm họ tên tiếng Việt chữ hoa phụ thuộc cấu hình PostgreSQL — P2

**Vị trí:** `server/src/lib/listQuery.ts` (helper `containsText`), `server/src/modules/a3-patients/service.ts:72`, `a5-doctors/service.ts:80`, hai file `*.api.test.ts` của A3/A5.

**Đã xác minh trong môi trường audit:** Hai test sẵn có truy vấn tên `NGUYỄN` trên các bản ghi mẫu có họ Nguyễn. API trả 200 với danh sách rỗng, khác kết quả mong đợi. Audit khởi tạo DB UTF-8 với locale C để cô lập dữ liệu. Cần xác nhận collation của môi trường demo/triển khai trước khi suy rộng lỗi.

**Ảnh hưởng và nghiệm thu:** Với cấu hình bị ảnh hưởng, Admin có thể bỏ sót tài khoản khi nhập họ tên từ danh sách khác. Chốt collation/matching cho tiếng Việt và đưa vào cấu hình chạy. Trên DB theo cấu hình dự kiến, `Nguyễn` và `NGUYỄN` trả cùng bản ghi phù hợp ở cả A3/A5, giữ đúng bộ lọc trạng thái và phân trang. Tìm không dấu chỉ thêm vào nếu nhóm có yêu cầu riêng.

## 4. UI/UX và accessibility

### F08 · Hướng dẫn dùng đồng thời “hai bước” và “4 bước” — P2

**Vị trí:** `client/src/pages/BookingGuidePage.tsx` và `BookingFormPage.tsx`.

**Đã thấy trên trình duyệt:** Dòng giới thiệu mô tả đặt lịch trong hai bước, sau đó tiêu đề quy trình in “4 bước”. Nội dung còn mô tả luồng đặt gói cho bản chưa hỗ trợ. Đây là vấn đề hướng dẫn thao tác. Hệ thống card, hero và hình minh họa của trang có vai trò về phân nhóm thông tin.

**Ảnh hưởng và xử lý:** Người dùng không rõ đang đếm bước trên màn hay giai đoạn toàn hành trình. Giữ layout và sửa copy theo cách đếm đã chốt, giải thích rõ phần sau thanh toán nếu tiếp tục liệt kê. CTA cuối trang đưa khách và bệnh nhân về đúng điểm vào, cùng quy tắc với trang chủ.

### F09 · Sidebar cố định làm tràn nội dung cổng Admin và Bác sĩ — P2

**Vị trí:** `client/src/components/admin/AdminSidebar.tsx:70`, `client/src/pages/AdminLayout.tsx:13–19`, `AdminDashboardPage.tsx:32`, `AdminPatientsPage.tsx:228–251`, `client/src/components/DoctorSidebar.tsx:78`, `client/src/pages/Layouts.tsx:99–104`, `DoctorSchedulePage.tsx:110`.

**Đã xác minh trên Edge:** Sidebar Admin rộng 248 px và sidebar Bác sĩ rộng 264 px. Ở 390 px, tiêu đề và bộ điều khiển của lịch bác sĩ xuống dòng mạnh, nút và ngày bị đẩy khỏi viewport. Ở cùng độ rộng, phần Tổng quan Admin bị cắt ngay sau sidebar. Đo bằng `document.documentElement.scrollWidth` sau khi dữ liệu lên:

| Màn | Viewport tablet → chiều rộng tài liệu | Viewport mobile → chiều rộng tài liệu |
| --- | --- | --- |
| Admin Tổng quan | 768 → 918 px | 390 → 844 px |
| Admin Bệnh nhân | 768 → 972 px | 390 → 972 px |
| Admin Lịch đặt khám | 768 → 768 px | 390 → 494 px |
| Bác sĩ Lịch làm việc | 768 → 794 px | 390 → 506 px |

**Ảnh hưởng:** Khó đọc lịch và thao tác chính trên thiết bị hẹp. Các màn public được kiểm ở 390 px không có overflow tài liệu trong lần đo này. Mức ưu tiên P2 giữ theo phạm vi demo desktop của Wiki.

**Đề xuất và nghiệm thu:** Cho sidebar thu gọn tại breakpoint phù hợp, giữ cấu trúc, token và desktop. Cho bộ lọc xuống hàng tự nhiên; bảng/lịch rộng cuộn trong container có nhãn và focus rõ. Ở 390/768 px, tài liệu không cuộn ngang ngoài container chủ ý; thao tác ngày, tuần, bộ lọc, phân trang và menu vẫn dùng được bằng bàn phím lẫn cảm ứng. Kiểm hồi quy ở 1280/1440 px.

### F10 · Lý do thăm khám xuất hiện trong form nhưng không được lưu vào phiếu — P1

**Vị trí:** `client/src/pages/BookingFormPage.tsx:74–76,191–214,385–388,745–756`, `server/src/modules/p5-booking/schema.ts:28–37`, `server/prisma/schema.prisma` (Appointment).

**Bằng chứng:** Form nhận input “Lý do thăm khám” và đưa vào phần tóm tắt. Đối chiếu payload tạo phiếu, schema API và model Appointment cho thấy dữ liệu này không có đường lưu. Đây là kết luận từ hợp đồng hai phía; vòng chính tạo phiếu và thanh toán đã chạy qua API với đúng các trường đang được hỗ trợ.

**Ảnh hưởng:** Bệnh nhân có thể kỳ vọng bác sĩ nhận được mô tả đã nhập, nên bỏ qua việc nói lại. UI hiện cũng nhắc “điều dưỡng” ở nội dung cảnh báo dị ứng dù Wiki chỉ định ba vai trò có tài khoản.

**Đề xuất và nghiệm thu:** Trong phạm vi hiện tại, bỏ ô “Lý do thăm khám” và phần tóm tắt tương ứng, hoặc ghi rõ mục đích nếu nhóm cần giữ ghi chú mang theo cho người dùng. Chỉ mở lại như dữ liệu gửi bác sĩ khi đã duyệt lưu và hiển thị xuyên vai trò. Sửa copy dị ứng theo vai trò có quyền xem thực tế.

### F11 · Tiêu đề tab cổng vai trò có thể giữ tên màn vừa bị chuyển hướng — P3

**Vị trí:** `client/src/App.tsx:88–95`, `client/src/routes.tsx`.

**Đã xác minh trên Edge:** Đang đăng nhập Admin, mở `/ho-so`. URL và H1 chuyển về `/admin` và “Tổng quan”, còn tab giữ “Hồ sơ bệnh nhân · SERELLE”. `PageNavigation` bỏ qua route của hai layout Admin/Doctor.

**Ảnh hưởng và xử lý:** Người dùng khó phân biệt các tab và nhận biết đích điều hướng. Cập nhật title từ metadata route cuối và giữ H1 đúng vai trò. Nghiệm thu qua redirect sai vai trò, F5 và điều hướng trong sidebar.

### Nhận định về thiết kế

Hero Rive, ảnh bàn tay, 3D chuyên khoa và bộ chữ hiện hữu tạo nhận diện xuyên trang. Ảnh ở 390 px cho thấy CTA chính và link hướng dẫn đọc được. Các chỉ số Admin xuất hiện từ dữ liệu seed/API và có ý nghĩa vận hành. Chưa có cơ sở để bỏ đồng loạt card, chip trạng thái, gradient hoặc animation. Những thay đổi có bằng chứng tập trung vào nội dung hứa làm được, bố cục màn hẹp và trạng thái tương tác.

## 5. Backlog theo thứ tự xử lý

| Ưu tiên | Mục | Điều kiện đóng |
| --- | --- | --- |
| P0 | F01 — Tích hợp luồng ghi hồ sơ khám | Bác sĩ ghi một kết quả mới bằng UI thật; đúng bệnh nhân đọc được sau reload; audit và phân quyền có kiểm chứng. |
| P0 trước khi phát hành ngoài demo | F02 — Chốt reset và vòng đời phiên | Hợp đồng production có xác minh, kiểm thử quyền/phiên và copy hỗ trợ đồng bộ. |
| P1 | F03, F04 — Điều chỉnh các điểm vào tính năng preview | Người dùng biết trạng thái trước khi nhập; không đi vào nhánh không thể gửi. |
| P1 | F06 — Chốt luồng đặt khám | CTA và route nhất quán; hồ sơ thiếu, slot hết, refresh và lỗi mạng đều có cách quay lại. |
| P1 | F07 — Hoàn thành P12/P15 | Nhắc thuốc lưu thật, báo đúng trạng thái email; badge không trôi. |
| P1 | F12 — Chốt lựa chọn thanh toán có thể thực hiện | Trạng thái phiếu và phương thức thanh toán khớp với thông tin đã chọn trước xác nhận. |
| P1 | F10 — Xử lý trường lý do khám | Form chỉ nhận dữ liệu có đích sử dụng rõ và copy khớp quyền thực tế. |
| P1 | F05 — Dùng API bài viết | List/detail/featured cùng dữ liệu; missing/empty/error được kiểm. |
| P2 | F08 — Sửa copy hướng dẫn và số bước | Một cách đếm dễ hiểu, khớp với luồng thực. |
| P2 | F13 — Tìm tên tiếng Việt | Test A3/A5 qua trên DB demo với từ khóa chữ hoa và chữ thường. |
| P2 | F09 — Responsive cổng bác sĩ/Admin | Đo và kiểm thao tác ở 390/768 px, hồi quy 1280/1440 px. |
| P3 | F11 — Đồng bộ tiêu đề tab | Title đúng ở route được chuyển hướng và các màn trong sidebar. |
| P3 | Đối chiếu tài liệu phát hành với luồng đã duyệt | Cập nhật phạm vi, ma trận, nguồn dữ liệu, các cờ demo và link ở đúng phiên bản sau khi nhóm chốt. |

**Kịch bản demo cần bảo vệ trước:** khách → đăng ký/đăng nhập → khai hồ sơ → đặt khám → thanh toán mô phỏng và nhận phiếu → bác sĩ tiếp nhận/hoàn tất → bệnh nhân xem kết quả → admin đối chiếu lịch, thanh toán và nhật ký. Đưa kịch bản này lên dữ liệu seed cố định, có ít nhất một lượt đúng ngày theo múi giờ Việt Nam. Các đề xuất ngoài phạm vi như lịch sử hiệu chỉnh, quản trị bài viết hoặc đặt gói chưa phải điều kiện nghiệm thu đồ án.

## 6. Kết quả chạy và bằng chứng

### Kiểm chứng trực tiếp trên main

- **Trình duyệt:** Microsoft Edge/Playwright tại **1440×900**, **768×1024**, **390×844**, dùng dữ liệu seed và mock tắt. Duyệt trang chủ, chuyên khoa, danh bạ, hướng dẫn, góc sức khỏe, tài khoản, các route bệnh nhân, bác sĩ và 7 màn Admin. Đăng nhập thành công ba vai trò về `/tong-quan`, `/bac-si/lich-hen`, `/admin`. Nhập sai mật khẩu báo lỗi ngay trên form. Khách mở `/admin` về login; bệnh nhân/bác sĩ mở `/admin` được chuyển về route theo vai trò. Đã xem trạng thái thông báo rỗng, loading ở danh mục và phiếu, lỗi đăng nhập và dữ liệu kết quả mẫu. Từ form đã chọn lịch bằng deep link hợp lệ, chạy xác nhận, tạo phiếu và thanh toán QR trên UI; API ghi nhận trạng thái `PAID`.
- **API và dữ liệu:** Chuyên khoa `200` với 6 mục. Đặt lịch qua hành trình API thật gồm xem slots `200`, tạo phiếu `201`, payment-info `200`, thanh toán QR mô phỏng `200`, đọc lại phiếu `200`. Trên phiếu mẫu trong ngày, bác sĩ đổi trạng thái `200`, ghi kết quả `200`, bệnh nhân đọc kết quả mới `200`. Đọc hóa đơn và PDF `200`; đánh dấu thông báo `204`; đọc danh sách nhắc thuốc `200`. Admin đọc được danh sách lịch, bệnh nhân, chuyên khoa, bác sĩ, thanh toán và nhật ký `200`. Tất cả thao tác ghi kể trên dùng DB audit riêng.
- **Quyền và phiên:** API của vai trò tương ứng trả `200`; bệnh nhân gọi API bác sĩ/Admin, bác sĩ gọi API bệnh nhân/Admin, Admin gọi API hồ sơ bệnh nhân/bác sĩ đều trả `403` trong các phép kiểm đã chọn. Khách gọi auth/me nhận `401`; logout `204`, auth/me của cùng client sau logout `401`. Chưa kết luận tuyệt đối về mọi cặp tài nguyên hoặc mọi thời điểm hết hạn.
- **Checkout local:** Bật mock để xem trang chủ, danh sách 12 bác sĩ mẫu và form đặt khám ở 1440 px. Route `/goi-kham` trở về trang chủ trên checkout này. Đối chiếu này chỉ dùng để nhận diện phiên bản làm việc hiện tại. Router server local chỉ mount auth/health và app routes local chưa có cổng Admin, nên không gộp các màn local thành một bản tích hợp với main.
- **Build và typecheck:** TypeScript client và server đều qua trên snapshot main. Vite production build qua. Có cảnh báo chunk entry **667,89 kB** sau minify, **196,41 kB** gzip theo log Vite. Giữ đây là số liệu build; chưa đo Core Web Vitals hay dùng lần tải dev lạnh để kết luận hiệu năng production.
- **Phạm vi chưa chạy hết:** chọn từng trường ngày/bác sĩ/slot bằng tay ở mọi điểm vào (kịch bản Edge dùng deep link với lựa chọn hợp lệ), tạo tài khoản và cập nhật hồ sơ qua UI, sửa giá/tạm ngưng/khóa tài khoản từ Admin rồi xác nhận ở phiên thứ hai, slot contention, SMTP, upload ảnh hồ sơ và kiểm thao tác với screen reader. Các trường hợp này nằm trong acceptance criteria hoặc giữ nhãn chưa xác minh. Không có thiết bị thật, phiên audit dùng viewport giả lập trên desktop Edge.

### Bản xem thử ba vai trò

`57e3179` được mở bằng Edge ở 768 px với `VITE_UI_PREVIEW=true`. Tab mới tự vào bệnh nhân mẫu. Đăng xuất tài khoản mặc định rồi đăng nhập từng vai trò cho thấy các màn **Hồ sơ & Kết quả khám**, **Lịch hẹn trong ngày** và **Quản lý tài khoản bệnh nhân**. Tải lại vẫn giữ vai trò demo. Network của các lượt kiểm chỉ ghi tải module frontend dưới `/src/api/`; không thấy request nghiệp vụ `/api/`. Không dùng số liệu hay thao tác ở đây làm bằng chứng lưu hồ sơ, thanh toán hoặc phân quyền trên main.

### Kiểm thử tự động

| Phép kiểm | Kết quả quan sát |
| --- | --- |
| Client Vitest | **249 pass, 1 fail**, thêm **2 lỗi khởi động worker**. Case cập nhật thông báo khóa tài khoản sau login/register không tìm được nút Đăng xuất. Chạy lại riêng `App.test.tsx`: 20 pass, lỗi cũ không lặp, một case khác timeout 5 giây. Kết quả chưa ổn định và chưa đủ để kết luận có lỗi đăng xuất trên ứng dụng. |
| Server Vitest trên DB test riêng | **716 pass, 4 fail**. Hai case sinh seed lớn timeout 5 giây. Hai case tìm `NGUYỄN` ở bệnh nhân/bác sĩ trả danh sách rỗng trên PostgreSQL 18 khởi tạo với collation C. Xem F13 để tái hiện và nghiệm thu. |
| TypeScript và build | Typecheck client/server và Vite build đã chạy qua. Hai migration được áp riêng lên DB chạy UI và DB test. |

### Ảnh bằng chứng

Tất cả dữ liệu nhìn thấy trong ảnh là fixture demo hoặc seed của DB audit.

| Mục | Ảnh |
| --- | --- |
| F01 — Bác sĩ dừng ở màn chờ sau đăng nhập và ở bước nhập kết quả | [Lịch hẹn hôm nay 1440](evidence/F01-doctor-today-placeholder-1440.png) · [Nhập kết quả 1440](evidence/F01-doctor-result-placeholder-1440.png) |
| F03 — Catalog và form nhập gói trên bản tắt mock | [Catalog 1440](evidence/F03-package-catalog-1440.png) · [Form gói 390](evidence/F03-package-booking-entry-390.png) |
| F04 — Tờ khai vẫn hiện tiến độ và nút lưu | [Chuẩn bị 390](evidence/F04-preparation-390.png) |
| F12 — Thanh toán tại phòng khám dẫn về phiếu chờ | [Lựa chọn trước xác nhận](evidence/F12-clinic-payment-choice-1440.png) · [Phiếu sau xác nhận](evidence/F12-clinic-pending-ticket-1440.png) |
| F06 — Form khách thấy trước khi đăng nhập | [Đặt lịch 390](evidence/public-dat-lich/chuyen-khoa-390.png) |
| F09 — Cổng Admin tràn ở tablet/mobile | [Bệnh nhân 768](evidence/F09-admin-patients-768.png) · [Tổng quan 390](evidence/responsive-admin-admin-390.png) · [Lịch đặt khám 390](evidence/responsive-admin-admin-lich-dat-kham-390.png) · [Bệnh nhân 390](evidence/responsive-admin-admin-benh-nhan-390.png) |
| F09 — Cổng Bác sĩ có sidebar chiếm chiều rộng | [Lịch làm việc 390](evidence/responsive-doctor-bac-si-lich-lam-viec-390.png) · [Lịch hôm nay 390](evidence/responsive-doctor-bac-si-lich-hen-390.png) |
| Bản xem thử, có nhãn dữ liệu minh họa | [Bệnh nhân 768](evidence/preview-patient-768.png) · [Bác sĩ 768](evidence/preview-doctor-768.png) · [Admin 768](evidence/preview-admin-768.png) |
| Mốc đối chiếu giao diện công khai | [Trang chủ 390](evidence/public-home-390.png) · [Góc sức khỏe 768](evidence/public-bai-viet-768.png) |


Báo cáo và ảnh là đầu ra của giai đoạn audit. Triển khai backlog chờ người phụ trách phê duyệt.

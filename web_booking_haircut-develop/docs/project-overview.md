# TÀI LIỆU TỔNG QUAN VÀ PHÂN TÍCH KIẾN TRÚC HỆ THỐNG
## HỆ THỐNG ĐẶT LỊCH VÀ QUẢN LÝ TIỆM CẮT TÓC THÔNG MINH TÍCH HỢP AI RECOMMENDATION (VINTAGE FADE BARBER SHOP SYSTEM)

---

| Thông tin tài liệu | Chi tiết |
| :--- | :--- |
| **Dự án** | Hệ thống đặt lịch và quản lý Barber Shop thông minh (Vintage Fade Barber Shop) |
| **Vai trò soạn thảo** | Senior Business Analyst + Solution Architect + Technical Writer |
| **Mục đích tài liệu** | Cung cấp cái nhìn toàn diện, chuẩn xác về nghiệp vụ, kiến trúc luồng dữ liệu và yêu cầu kỹ thuật của toàn bộ hệ thống |
| **Đối tượng sử dụng** | Backend Developer, Frontend Developer, QA/QC Engineer, Project Manager, Lập trình viên mới tham gia dự án |
| **Phiên bản** | v1.0 (Master Overview based on WD-09 Workbook & Core Architecture) |
| **Ngày cập nhật** | 14/07/2026 |

---

## MỤC LỤC TÀI LIỆU

1. [Giới thiệu đề tài](#1-giới-thiệu-đề-tài)
2. [Tổng quan hệ thống](#2-tổng-quan-hệ-thống)
3. [Các Actor trong hệ thống](#3-các-actor-trong-hệ-thống)
4. [Danh sách toàn bộ chức năng theo Actor](#4-danh-sách-toàn-bộ-chức-năng-theo-actor)
5. [Phân tích chi tiết từng chức năng](#5-phân-tích-chi-tiết-từng-chức-năng)
6. [User Story toàn hệ thống](#6-user-story-toàn-hệ-thống)
7. [Business Rules (Quy tắc nghiệp vụ)](#7-business-rules-quy-tắc-nghiệp-vụ)
8. [Workflow của từng Actor](#8-workflow-của-từng-actor)
9. [Luồng dữ liệu (Data Flow)](#9-luồng-dữ-liệu-data-flow)
10. [Các Module của hệ thống](#10-các-module-của-hệ-thống)
11. [Mối quan hệ và phụ thuộc giữa các Module](#11-mối-quan-hệ-và-phụ-thuộc-giữa-các-module)
12. [Định hướng phát triển (MVP vs Future Enhancement)](#12-định-hướng-phát-triển-mvp-vs-future-enhancement)
13. [Danh sách Use Case tổng hợp](#13-danh-sách-use-case-tổng-hợp)
14. [Kết luận](#14-kết-luận)

---

## 1. GIỚI THIỆU ĐỀ TÀI

### 1.1 Tên đề tài
**Xây dựng Hệ thống đặt lịch cắt tóc trực tuyến và quản lý vận hành Barber Shop thông minh tích hợp trí tuệ nhân tạo (AI Recommendation) hỗ trợ tư vấn kiểu tóc – Vintage Fade Barber Shop.**

### 1.2 Mục tiêu đề tài
- **Tự động hóa toàn bộ quy trình đặt lịch và tiếp nhận khách hàng**: Loại bỏ phương thức ghi chép thủ công qua sổ sách hoặc tin nhắn cá nhân, giúp khách hàng chủ động chọn thời gian, dịch vụ và Barber yêu thích 24/7.
- **Tối ưu hóa hiệu suất làm việc của Barber và Lễ tân**: Kiểm soát chính xác ca làm việc, lịch hẹn trống (Available Slots) và tiến độ phục vụ khách tại quầy theo thời gian thực (Real-time tracking), ngăn chặn tuyệt đối tình trạng trùng lịch (Double Booking).
- **Nâng cao trải nghiệm cá nhân hóa bằng Trí tuệ nhân tạo (AI Engine)**: Ứng dụng công nghệ xử lý ảnh (Computer Vision) để phân tích hình thái khuôn mặt của khách hàng (mặt tròn, mặt vuông, mặt trái xoan, mặt dài...), từ đó mapping với kho mẫu tóc chuẩn (Hairstyle Gallery) để đưa ra các gợi ý kiểu tóc chuẩn xác, hiện đại.
- **Cung cấp công cụ quản trị toàn diện cho Chủ tiệm (Admin/Manager)**: Theo dõi chặt chẽ doanh thu, dòng tiền, hiệu suất thợ cắt tóc, quản lý kho dịch vụ, đánh giá phản hồi của khách hàng và đối soát hóa đơn minh bạch.

### 1.3 Bài toán cần giải quyết & Vấn đề của quy trình đặt lịch truyền thống
Trước khi có ứng dụng web **Vintage Fade Barber Shop**, các tiệm cắt tóc truyền thống thường phải đối mặt với các nhược điểm nghiêm trọng sau:

| Vấn đề nghiệp vụ | Thực trạng truyền thống | Hệ quả tạo ra |
| :--- | :--- | :--- |
| **Quản lý lịch hẹn thủ công** | Khách gọi điện hoặc nhắn tin qua Zalo/Facebook/Hotline. Nhân viên ghi chép vào sổ tay hoặc bảng Excel đơn lẻ. | Dễ xảy ra sai sót, ghi đè lịch, trùng giờ cắt của 1 thợ khiến khách đến tiệm phải ngồi chờ đợi nhiều giờ đồng hồ gây ức chế. |
| **Thiếu minh bạch về dịch vụ & giá cả** | Khách hàng không nắm được trọn gói giá các dịch vụ đi kèm (uốn, nhuộm, tẩy, cạo mặt, gội đầu dưỡng sinh...) cho đến khi ra quầy thanh toán. | Tạo cảm giác bị "chặt chém", thiếu tin tưởng, khó upsell các combo dịch vụ cao cấp. |
| **Phân bổ thời gian thợ cắt tóc kém** | Thợ cắt tóc (Barber) không biết trước ngày hôm nay mình có bao nhiêu khách, vào khung giờ nào để chuẩn bị dụng cụ hoặc xin nghỉ phép hợp lý. | Thợ thụ động, lúc quá tải lúc ngồi không, năng suất lao động và thu nhập bấp bênh. |
| **Khó khăn trong tư vấn kiểu tóc** | Khách đến tiệm thường mô tả chung chung ("cắt ngắn cho em", "cắt sao cho hợp là được"), thợ cắt theo cảm tính hoặc nhìn ảnh mạng không khớp khuôn mặt thực tế. | Khách không hài lòng sau khi cắt xong, dễ phát sinh tranh cãi, tỷ lệ quay lại (Retention rate) thấp. |
| **Thất thoát dòng tiền & Thiếu báo cáo** | Lễ tân thu tiền mặt hoặc chuyển khoản cá nhân, cuối ngày đối soát thủ công bằng sổ sách. | Khó kiểm soát doanh thu thực tế, khó tính hoa hồng cho thợ, quản lý không nắm bắt được dịch vụ nào hoặc thợ nào đang được yêu thích nhất. |

### 1.4 Giải pháp của hệ thống
Hệ thống **Vintage Fade Barber Shop** cung cấp một giải pháp chuyển đổi số toàn diện bao gồm:
1. **Nền tảng đặt lịch trực tuyến thông minh (Smart Booking Engine)**: Tính toán tự động tổng thời lượng dịch vụ được chọn (như Cắt tóc 45 phút + Gội đầu 30 phút = 75 phút) và kiểm tra chính xác các khe thời gian trống (Slot) của Barber để giữ chỗ.
2. **Cơ chế thanh toán đặt cọc an toàn (Deposit & Online Payment)**: Tích hợp cổng thanh toán QR Banking/Ví điện tử yêu cầu thanh toán cọc (Ví dụ: 30% - 50% hoặc số tiền cố định) để xác nhận đặt lịch, giảm thiểu tối đa tình trạng đặt lịch ảo (Spam/No-show).
3. **Phân hệ AI Recommendation & Hairstyle Gallery**: Khách hàng chỉ cần tải ảnh khuôn mặt rõ nét lên hệ thống, AI Engine sẽ phân tích đặc điểm hình học khuôn mặt và đề xuất Top các mẫu tóc hot trend phù hợp nhất từ cơ sở dữ liệu thực tế của tiệm.
4. **Quy trình giám sát khép kín tại quầy (POS & Service Monitoring)**: Lễ tân tiếp nhận check-in, cập nhật trạng thái "Đang cắt" -> "Hoàn thành", xử lý thanh toán hóa đơn cuối cùng (trừ đi tiền cọc, tính voucher giảm giá) và in biên lai tự động.

### 1.5 Đối tượng sử dụng hệ thống
Hệ thống được thiết kế tối ưu giao diện và phân quyền riêng biệt cho 4 đối tượng (Actor) chính:
- **Khách hàng (Customer)**: Người có nhu cầu tìm kiếm Barber, tư vấn kiểu tóc bằng AI, đặt lịch cắt tóc trực tuyến, thanh toán và đánh giá dịch vụ.
- **Thợ cắt tóc (Barber)**: Nhân viên chuyên môn thực hiện dịch vụ cắt tóc, cần xem ca làm việc, xác nhận lịch hẹn được gán, quản lý gallery mẫu tóc cá nhân và theo dõi phản hồi từ khách hàng.
- **Lễ tân (Receptionist)**: Nhân viên trực quầy có nhiệm vụ đón tiếp khách check-in, tạo lịch hẹn nhanh cho khách vãng lai (Walk-in booking), theo dõi trạng thái dịch vụ và xử lý thanh toán hóa đơn.
- **Quản trị viên (Admin / Manager)**: Chủ sở hữu hoặc Quản lý cấp cao chịu trách nhiệm vận hành toàn bộ hệ thống, cấu hình dịch vụ, quản lý nhân sự, kiểm duyệt đánh giá và phân tích dữ liệu kinh doanh.

---

## 2. TỔNG QUAN HỆ THỐNG

### 2.1 Luồng hoạt động tổng quát của hệ thống (End-to-End Operational Flow)

Kiến trúc vận hành của **Vintage Fade Barber Shop** được xây dựng theo mô hình **Khép kín theo thời gian thực (Closed-loop Real-time Workflow)**. Dưới đây là luồng đi chuẩn xác của một vòng đời dịch vụ từ lúc bắt đầu cho đến khi kết thúc:

```mermaid
sequenceDiagram
    autonumber
    actor C as Khách hàng (Customer)
    actor B as Thợ cắt tóc (Barber)
    actor R as Lễ tân (Receptionist)
    actor A as Quản trị viên (Admin)
    participant S as Hệ thống Web (Booking Engine / AI / POS)
    participant DB as Cơ sở dữ liệu (Database)

    Note over C,S: GIAI ĐOẠN 1: TƯ VẤN & ĐẶT LỊCH TRỰC TUYẾN
    C->>S: Truy cập Website & Đăng nhập / Đăng ký
    C->>S: Tải ảnh khuôn mặt lên chức năng AI Recommendation
    S->>DB: Phân tích hình thái khuôn mặt & Truy xuất Hairstyle Gallery
    DB-->>S: Trả về danh sách kiểu tóc phù hợp với khuôn mặt
    S-->>C: Hiển thị gợi ý mẫu tóc & cho phép chọn nhanh Barber chuyên tạo kiểu đó
    C->>S: Chọn Dịch vụ, chọn Barber, chọn Ngày & Khung giờ (Slot)
    S->>DB: Kiểm tra tính hợp lệ & khóa tạm thời Slot (Prevent Double Booking)
    C->>S: Thực hiện thanh toán Tiền cọc (Deposit) qua QR Banking / Online
    S->>DB: Cập nhật Booking Status -> "Pending Confirmation" / "Confirmed"
    S-->>B: Gửi thông báo có lịch hẹn mới cần xác nhận

    Note over B,R: GIAI ĐOẠN 2: TIẾP NHẬN & PHỤC VỤ TẠI CỬA HÀNG
    B->>S: Xem danh sách lịch hẹn & Nhấn "Xác nhận lịch" (Confirmed)
    S-->>C: Gửi thông báo "Lịch hẹn đã được Barber xác nhận thành công"
    C->>R: Đến tiệm theo đúng giờ hẹn & đọc SĐT / Mã booking để Check-in
    R->>S: Kiểm tra lịch hẹn trên giao diện Lễ tân & bấm "Check-in / Đang phục vụ" (In Progress)
    S->>DB: Cập nhật trạng thái Booking & Service -> "In Progress"
    B->>C: Thực hiện dịch vụ cắt tóc và tạo kiểu theo yêu cầu
    B->>S: Hoàn tất dịch vụ & bấm "Hoàn thành" (Completed) trên màn hình Barber

    Note over R,C: GIAI ĐOẠN 3: THANH TOÁN & ĐÁNH GIÁ
    R->>S: Mở chi tiết Hóa đơn (Invoice), áp dụng Voucher (nếu có) & Trừ tiền đặt cọc
    R->>C: Thông báo số tiền còn lại cần thanh toán (Tiền mặt / Quét QR hóa đơn)
    C->>R: Thanh toán hoàn tất
    R->>S: Nhấn "Xác nhận thanh toán" & In biên lai
    S->>DB: Cập nhật Booking Status -> "Completed & Paid", ghi nhận Doanh thu
    S-->>C: Gửi thông báo mời đánh giá chất lượng dịch vụ
    C->>S: Chấm điểm 1-5 sao & Viết nhận xét cho Barber / Dịch vụ
    S->>DB: Lưu Review & Tự động tính lại điểm trung bình (Average Rating) của Barber
    A->>S: Kiểm duyệt Review, giám sát Dashboard Doanh thu & Quản trị hệ thống
```

### 2.2 Giải thích chi tiết các bước trong luồng vận hành

1. **Bước 1: Tư vấn và lựa chọn dịch vụ bằng Trí tuệ nhân tạo (AI Recommendation)**
   - Khách hàng đăng nhập vào hệ thống, sử dụng công cụ AI bằng cách chụp hoặc tải ảnh khuôn mặt trực tiếp từ thiết bị.
   - Hệ thống tiến hành xử lý ảnh, nhận dạng đường nét hình học (Shape Recognition) và đối chiếu với bảng `hairstyles` cùng `face_analyses` trong cơ sở dữ liệu.
   - Khách hàng nhận được danh sách 3 - 5 mẫu tóc tối ưu nhất, kèm theo danh sách các thợ cắt tóc (Barber) có thế mạnh tạo kiểu các mẫu tóc này. Khách hàng có thể nhấn lưu kiểu tóc vào danh sách yêu thích (`hairstyle_favorites`) hoặc bấm "Đặt lịch ngay".

2. **Bước 2: Chọn lịch hẹn và Khóa khung giờ (Slot Locking Mechanism)**
   - Khách hàng chọn chi nhánh, chọn dịch vụ (Cắt, gội, uốn...), hệ thống tự động cộng dồn thời gian thực hiện (`total_duration`).
   - Khách hàng chọn Barber mong muốn. Hệ thống truy vấn bảng `barber_schedules` kết hợp với các `bookings` hiện có để hiển thị chính xác các khung giờ trống hợp lệ (mỗi slot thường cách nhau 30 hoặc 45 phút).
   - Ngay khi khách hàng nhấn chọn slot và bước sang trang thanh toán, hệ thống thực hiện **Khóa mềm (Soft Lock)** khung giờ đó trong vòng 10 - 15 phút để đảm bảo không có khách hàng khác đặt trùng slot trong lúc người này đang thao tác thanh toán cọc.

3. **Bước 3: Thanh toán đặt cọc (Deposit Payment)**
   - Để bảo vệ thời gian của Barber và tránh tình trạng đặt lịch ảo (No-show), hệ thống yêu cầu thanh toán cọc trước (hoặc thanh toán toàn bộ tùy lựa chọn).
   - Khách hàng quét mã QR động được sinh ra từ hệ thống. Khi webhook từ cổng thanh toán trả về thành công (`payment_status = 'Success'`), trạng thái lịch hẹn chuyển từ `Draft/Pending Payment` sang `Pending Confirmation` (hoặc `Confirmed` tự động nếu cấu hình tiệm cho phép).

4. **Bước 4: Barber xác nhận và Lễ tân Check-in tại quầy**
   - Barber nhận được thông báo lịch mới trên màn hình làm việc cá nhân và tiến hành xác nhận (`Booking Status = Confirmed`).
   - Khi khách đến cửa hàng đúng giờ, Lễ tân tìm kiếm mã booking hoặc số điện thoại, nhấn nút **Check-in / Bắt đầu phục vụ (`In Progress`)**. Lúc này, hệ thống ghi nhận thời gian thực tế bắt đầu phục vụ.

5. **Bước 5: Thực hiện dịch vụ và Kiểm soát tiến độ (`Service Execution Tracking`)**
   - Trong quá trình cắt tóc, Barber có thể xem lại hình ảnh mẫu tóc AI mà khách đã chọn trong hồ sơ booking.
   - Nếu khách hàng có nhu cầu phát sinh thêm dịch vụ tại quầy (Ví dụ: đang cắt tóc muốn thêm gội đầu massage hoặc cạo râu), Lễ tân hoặc Barber có thể bổ sung trực tiếp `booking_services` vào đơn hiện tại mà không làm gián đoạn luồng dữ liệu.
   - Sau khi hoàn tất tất cả các hạng mục dịch vụ, Barber nhấn **Hoàn thành (`Completed`)** trên hệ thống.

6. **Bước 6: Thanh toán hóa đơn cuối cùng (Final POS Checkout)**
   - Lễ tân mở màn hình Thanh toán (`UC_LT_01`). Hệ thống tự động tính toán:  
     `Tổng tiền hóa đơn = Tổng giá dịch vụ - Tiền đặt cọc đã trả - Giảm giá Voucher (nếu hợp lệ)`
   - Lễ tân chọn hình thức thanh toán (Tiền mặt hoặc Chuyển khoản QR hóa đơn), thu đủ tiền và nhấn xác nhận. Hệ thống cập nhật hóa đơn `invoices` thành `Paid`, đồng bộ dữ liệu vào Dashboard doanh thu của Admin và gửi hóa đơn điện tử cho khách.

7. **Bước 7: Đánh giá chất lượng và Kiểm duyệt (Review & Moderation)**
   - Sau khi hóa đơn được thanh toán xong, luồng đánh giá (`UC_KH_12`) mới được mở khóa. Khách hàng chấm điểm số sao cho thợ và từng dịch vụ cụ thể.
   - Điểm số rating của Barber (`average_rating`, `total_reviews`) được trigger cập nhật tự động trong database để phản ánh năng lực thực tế. Admin có quyền rà soát và ẩn/xóa các nhận xét spam hoặc vi phạm chuẩn mực.

---

## 3. CÁC ACTOR TRONG HỆ THỐNG

Hệ thống phân chia quyền hạn dựa trên cơ chế **Role-Based Access Control (RBAC)** được quản lý thông qua trường `role` trong bảng `users` và các `middlewares` kiểm tra quyền hạn tại Backend (`verifyToken`, `verifyRole`).

| Actor | Vai trò hệ thống | Mô tả chức năng & Quyền hạn chi tiết | Phạm vi truy cập UI |
| :--- | :--- | :--- | :--- |
| **Customer**<br>*(Khách hàng)* | Người dùng cuối sử dụng dịch vụ | - Đăng ký, đăng nhập tài khoản bằng Email/Password.<br>- Quản lý hồ sơ cá nhân, xem danh sách thợ và bảng giá dịch vụ.<br>- Sử dụng tính năng AI Recommendation tải ảnh phân tích kiểu tóc.<br>- Thực hiện đặt lịch trực tuyến, chọn thợ, chọn khung giờ và thanh toán cọc.<br>- Hủy lịch hẹn (theo quy định thời gian cho phép).<br>- Xem lịch sử các buổi cắt tóc và viết đánh giá (Review) sau khi hoàn thành. | Giao diện Khách hàng (`/`, `/booking`, `/ai-recommendation`, `/profile`, `/history`) |
| **Barber**<br>*(Thợ cắt tóc)* | Nhân viên chuyên môn thực hiện dịch vụ | - Đăng nhập tài khoản dành riêng cho thợ cắt tóc.<br>- Xem danh sách lịch hẹn được phân công theo ngày/tuần.<br>- Xác nhận hoặc từ chối lịch hẹn mới đặt.<br>- Cập nhật trạng thái thực hiện dịch vụ (`In Progress`, `Completed`, `Cancelled`).<br>- Quản lý lịch làm việc cá nhân, đăng ký ca làm hoặc gửi yêu cầu xin nghỉ/đổi ca.<br>- Quản lý gallery mẫu tóc cá nhân (thêm, sửa, xóa các kiểu tóc thợ thực hiện).<br>- Xem điểm số đánh giá và phản hồi của khách hàng dành cho mình (Chỉ đọc - Read only, không có quyền sửa/xóa review). | Giao diện Barber (`/barber/dashboard`, `/barber/schedules`, `/barber/bookings`, `/barber/gallery`, `/barber/reviews`) |
| **Receptionist**<br>*(Lễ tân)* | Nhân viên trực quầy điều phối & thu ngân | - Đăng nhập vào giao diện quản lý quầy Lễ tân.<br>- Quản lý toàn bộ lịch hẹn trong ngày của cửa hàng, hỗ trợ Check-in cho khách đến.<br>- Tạo lịch hẹn nhanh trực tiếp tại quầy cho khách vãng lai (Walk-in Booking).<br>- Theo dõi và điều phối trạng thái dịch vụ, gán hoặc đổi Barber khi thợ hiện tại gặp sự cố hoặc quá tải.<br>- Bổ sung dịch vụ phát sinh vào lịch hẹn đang thực hiện.<br>- Xử lý thanh toán hóa đơn cuối cùng, trừ tiền cọc, áp mã Voucher, xác nhận thu tiền (Tiền mặt/QR) và in biên lai. | Giao diện Lễ tân (`/receptionist/pos`, `/receptionist/bookings`, `/receptionist/service-status`) |
| **Admin / Manager**<br>*(Quản trị viên)* | Chủ sở hữu / Người quản lý toàn diện | - Có quyền hạn cao nhất, truy cập và kiểm soát toàn bộ các module trong hệ thống.<br>- Quản lý tài khoản người dùng (Khách hàng, Thợ cắt tóc, Lễ tân): Thêm, sửa, xóa, khóa/mở khóa tài khoản, phân quyền.<br>- Quản lý danh mục và dịch vụ cắt tóc (thiết lập giá, thời gian, mô tả, trạng thái).<br>- Quản lý cấu hình Hairstyle Gallery toàn hệ thống và dữ liệu huấn luyện AI Recommendation.<br>- Theo dõi Dashboard thống kê kinh doanh trực quan (Doanh thu theo ngày/tháng, top thợ xuất sắc, top dịch vụ hot).<br>- Quản lý hóa đơn, đối soát dòng tiền và xuất báo cáo tài chính.<br>- Kiểm duyệt đánh giá của khách hàng, phản hồi review hoặc ẩn/xóa vi phạm.<br>- Quản lý chương trình khuyến mãi và mã giảm giá (Vouchers). | Giao diện Quản trị viên (`/admin/dashboard`, `/admin/users`, `/admin/barbers`, `/admin/services`, `/admin/bookings`, `/admin/invoices`, `/admin/ai-data`, `/admin/reviews`) |

---

## 4. DANH SÁCH TOÀN BỘ CHỨC NĂNG THEO ACTOR

Dưới đây là bảng phân rã cấu trúc chức năng toàn diện được tổng hợp từ tất cả các sheet khảo sát (`DSCN`, `KH`, `BB`, `LT`, `ADMIN`, `QLCV`, `Mô tả db`).

### 4.1 Phân hệ Khách hàng (Customer Features)
| Mã UC | Tên chức năng | Mô tả tóm tắt nghiệp vụ | Bảng DB tác động chính |
| :--- | :--- | :--- | :--- |
| `UC_KH_01` | **Đăng ký tài khoản** | Cho phép khách hàng mới tạo tài khoản bằng Email, Họ tên, SĐT và Mật khẩu (có mã hóa Bcrypt). | `users` |
| `UC_KH_02` | **Đăng nhập & Xác thực** | Xác thực thông tin đăng nhập, cấp phát JWT Access Token & Refresh Token, định tuyến đúng quyền Customer. | `users` |
| `UC_KH_03` | **Quản lý hồ sơ cá nhân** | Xem và chỉnh sửa thông tin cá nhân (Họ tên, SĐT, Avatar). Khóa chỉnh sửa Email/Username để bảo mật. | `users` |
| `UC_KH_04` | **Xem danh sách Barber** | Hiển thị danh sách thợ cắt tóc kèm hình ảnh, cấp bậc (Senior, Master), điểm số rating trung bình và tiểu sử. | `barbers`, `users` |
| `UC_KH_05` | **Xem danh mục & Dịch vụ** | Hiển thị các nhóm dịch vụ (Cắt, uốn, nhuộm, chăm sóc da...) với giá niêm yết rõ ràng và thời lượng thực hiện. | `services`, `service_categories` |
| `UC_KH_06` | **Upload ảnh khuôn mặt** | Cho phép tải ảnh chân dung lên hệ thống để chuẩn bị cho luồng phân tích AI (hỗ trợ JPG/PNG, kiểm tra dung lượng). | `face_analyses` |
| `UC_KH_07` | **AI Gợi ý kiểu tóc** | AI phân tích đặc điểm khuôn mặt (tròn, vuông, dài...), truy xuất kho dữ liệu và gợi ý Top mẫu tóc phù hợp nhất. | `face_analyses`, `hairstyles`, `hairstyle_images` |
| `UC_KH_08` | **Lưu kiểu tóc yêu thích** | Cho phép khách hàng nhấn "Yêu thích" để lưu lại các mẫu tóc đẹp vào bộ sưu tập cá nhân để tiện tham khảo sau này. | `hairstyle_favorites` |
| `UC_KH_09` | **Đặt lịch cắt tóc trực tuyến** | Luồng đặt lịch hoàn chỉnh: Chọn dịch vụ -> Chọn thợ -> Chọn ngày giờ trống -> Hệ thống khóa slot tạm thời. | `bookings`, `booking_services`, `barber_schedules` |
| `UC_KH_10` | **Thanh toán đặt cọc online** | Tích hợp thanh toán cọc qua cổng QR Banking / Ví điện tử để xác nhận lịch hẹn (Xác thực qua Webhook). | `payments`, `bookings` |
| `UC_KH_11` | **Hủy lịch hẹn & Hoàn cọc** | Cho phép tự hủy lịch hẹn trước thời hạn quy định (ví dụ trước 2 giờ). Hệ thống tự động mở lại slot và xử lý hoàn cọc. | `bookings`, `booking_status_logs`, `payments` |
| `UC_KH_12` | **Xem lịch sử đặt lịch** | Danh sách toàn bộ các lịch hẹn trong quá khứ và hiện tại kèm bộ lọc trạng thái (`Pending`, `Confirmed`, `Completed`, `Cancelled`). | `bookings`, `booking_services`, `invoices` |
| `UC_KH_13` | **Đánh giá Barber & Dịch vụ** | Chấm điểm số sao (1 - 5 sao) và viết lời xét cho thợ và từng dịch vụ sau khi buổi cắt tóc hoàn thành (`Completed`). | `reviews`, `service_reviews`, `barbers` |
| `UC_KH_14` | **Xem thông báo cá nhân** | Nhận và xem các thông báo về trạng thái lịch hẹn, xác nhận thanh toán hoặc nhắc nhở lịch sắp diễn ra. | `notifications` |

---

### 4.2 Phân hệ Thợ cắt tóc (Barber Features)
| Mã UC | Tên chức năng | Mô tả tóm tắt nghiệp vụ | Bảng DB tác động chính |
| :--- | :--- | :--- | :--- |
| `UC_BB_01` | **Xác nhận / Từ chối lịch hẹn** | Xem các lịch hẹn mới được khách đặt hoặc Lễ tân phân công. Nhấn xác nhận để chốt lịch hoặc từ chối nếu có lý do chính đáng. | `bookings`, `booking_status_logs`, `notifications` |
| `UC_BB_02` | **Cập nhật trạng thái dịch vụ** | Chuyển đổi trạng thái phục vụ của khách tại quầy: từ `Confirmed` sang `In Progress` (Đang cắt) và `Completed` (Xong). | `bookings`, `booking_services`, `booking_status_logs` |
| `UC_BB_03` | **Quản lý gallery kiểu tóc** | Tự tải lên, chỉnh sửa và quản lý danh sách hình ảnh các mẫu tóc thực tế do chính tay Barber cắt để quảng bá chuyên môn. | `hairstyles`, `hairstyle_images` |
| `UC_BB_04` | **Quản lý hồ sơ Barber** | Cập nhật tiểu sử cá nhân, thế mạnh kỹ thuật (Fade, Undercut, Tattoo tóc...) và số năm kinh nghiệm. | `barbers`, `users` |
| `UC_BB_05` | **Xem đánh giá từ khách hàng** | Xem thống kê số sao trung bình và đọc toàn bộ bình luận nhận xét của khách dành cho mình (Quyền Read-Only). | `reviews`, `service_reviews`, `barbers` |
| `UC_BB_06` | **Quản lý lịch làm việc cá nhân** | Xem lịch phân ca làm việc, đăng ký lịch làm hàng tuần, gửi yêu cầu xin nghỉ/đổi ca và bấm trạng thái bận đột xuất. | `barber_schedules` |

---

### 4.3 Phân hệ Lễ tân (Receptionist Features)
| Mã UC | Tên chức năng | Mô tả tóm tắt nghiệp vụ | Bảng DB tác động chính |
| :--- | :--- | :--- | :--- |
| `UC_LT_01` | **Quản lý lịch hẹn tại quầy** | Xem toàn bộ danh sách booking trong ngày của cửa hàng, tìm kiếm khách hàng theo SĐT/Mã booking, hỗ trợ Check-in. | `bookings`, `users`, `barbers` |
| `UC_LT_02` | **Tạo lịch hẹn nhanh (Walk-in)** | Tạo booking trực tiếp cho khách hàng vãng lai đến tiệm mà không đặt trước qua mạng, tự động tìm và gán thợ đang rảnh. | `bookings`, `booking_services`, `users` |
| `UC_LT_03` | **Quản lý trạng thái dịch vụ** | Theo dõi bảng điều khiển tiến độ của toàn cửa hàng. Gán hoặc thay đổi Barber phục vụ nếu có sự cố thay đổi ca đột xuất. | `bookings`, `booking_services`, `employees` |
| `UC_LT_04` | **Bổ sung dịch vụ phát sinh** | Thêm các dịch vụ phụ (gội, uốn, cạo râu...) vào đơn hàng của khách đang thực hiện mà không cần tạo lịch hẹn mới. | `booking_services`, `invoices`, `bookings` |
| `UC_LT_05` | **Thanh toán hóa đơn & In POS** | Mở hóa đơn cuối cùng, trừ tiền đặt cọc đã đóng, nhập mã Voucher giảm giá, thu tiền mặt/QR code và xác nhận in biên lai. | `invoices`, `invoice_details`, `payments`, `bookings`, `vouchers` |

---

### 4.4 Phân hệ Quản trị viên (Admin / Manager Features)
| Mã UC | Tên chức năng | Mô tả tóm tắt nghiệp vụ | Bảng DB tác động chính |
| :--- | :--- | :--- | :--- |
| `UC_AD_01` | **Quản lý lịch hẹn toàn diện** | Giám sát toàn bộ các booking trên hệ thống, lọc theo ngày/chi nhánh/thợ/trạng thái. Có quyền can thiệp hủy hoặc đổi lịch khi cần. | `bookings`, `booking_services`, `booking_status_logs` |
| `UC_AD_02` | **Quản lý người dùng (Users)** | CRUD thông tin tài khoản (Khách, Thợ, Lễ tân), tìm kiếm, phân quyền, khóa/mở khóa tài khoản (Active/Inactive). | `users` |
| `UC_AD_03` | **Quản lý nhân viên & Barber** | CRUD hồ sơ chuyên môn Barber, thiết lập mức lương, cấp bậc (Junior/Senior/Master), gán chi nhánh và phê duyệt ca làm việc. | `employees`, `barbers`, `barber_schedules` |
| `UC_AD_04` | **Quản lý dịch vụ & Danh mục** | CRUD danh mục và dịch vụ cắt tóc, cấu hình giá bán, thời gian thực hiện chuẩn, mức đặt cọc và upload ảnh minh họa. | `services`, `service_categories` |
| `UC_AD_05` | **Quản lý Hairstyle Gallery** | Quản lý kho mẫu tóc chuẩn toàn hệ thống, gắn nhãn (Tags) theo từng kiểu khuôn mặt để phục vụ hệ thống AI. | `hairstyles`, `hairstyle_images` |
| `UC_AD_06` | **Quản lý AI Recommendation Data**| Thiết lập các quy tắc mapping giữa hình thái khuôn mặt và kiểu tóc, đồng bộ dữ liệu mới vào AI Engine. | `hairstyles`, `face_analyses` |
| `UC_AD_07` | **Dashboard thống kê kinh doanh** | Biểu đồ trực quan hóa doanh thu theo ngày/tuần/tháng, tỷ lệ lấp đầy lịch hẹn, top thợ xuất sắc và top dịch vụ được yêu thích. | `invoices`, `bookings`, `booking_services`, `barbers` |
| `UC_AD_08` | **Quản lý doanh thu & Giao dịch** | Đối soát chi tiết từng hóa đơn, kiểm tra trạng thái cổng thanh toán (Thành công/Hoàn tiền) và xuất dữ liệu báo cáo Excel/PDF. | `invoices`, `invoice_details`, `payments` |
| `UC_AD_09` | **Quản lý & Kiểm duyệt Review** | Xem toàn bộ đánh giá của khách, lọc theo số sao. Có quyền soạn thảo phản hồi hoặc ẩn/xóa các đánh giá spam, phản cảm. | `reviews`, `service_reviews` |
| `UC_AD_10` | **Quản lý Mã giảm giá (Vouchers)**| Tạo và quản lý mã khuyến mãi, quy định mức giảm (% hoặc số tiền cứng), điều kiện đơn tối thiểu, thời hạn và số lượng. | `vouchers` |

---

## 5. PHÂN TÍCH CHI TIẾT TỪNG CHỨC NĂNG

Dưới đây là phần phân tích kỹ thuật và nghiệp vụ chuyên sâu cho các chức năng cốt lõi của hệ thống, được mô tả đầy đủ các thông số từ tiền điều kiện, luồng xử lý, bảng dữ liệu đến các rào cản kỹ thuật cần khắc phục.

### 5.1 Chức năng Đặt lịch cắt tóc trực tuyến (`UC_KH_09`)

#### 5.1.1 Mục đích
Cho phép khách hàng chủ động chọn chi nhánh, các dịch vụ mong muốn, thợ cắt tóc yêu thích và chọn chính xác khung giờ rảnh phù hợp để giữ chỗ, đảm bảo khi đến tiệm sẽ được phục vụ ngay mà không phải chờ đợi.

#### 5.1.2 Người sử dụng
Khách hàng (Customer).

#### 5.1.3 Tiền điều kiện
- Khách hàng đã đăng nhập thành công vào hệ thống (`jwt_token` hợp lệ với `role = 'customer'`).
- Hệ thống có ít nhất 1 Barber đang hoạt động (`status = 'Active'`) và có lịch làm việc trong ngày được chọn.
- Các dịch vụ được chọn ở trạng thái `Active`.

#### 5.1.4 Luồng sự kiện chính (Normal Flow)
1. Khách hàng truy cập trang Đặt lịch (`/booking`).
2. **Bước 1 - Chọn dịch vụ**: Khách hàng tích chọn một hoặc nhiều dịch vụ (Ví dụ: Cắt tóc phong cách Vintage 100k + Gội đầu massage 50k). Hệ thống tính toán và hiển thị ngay: `Tổng thời lượng = 75 phút`, `Tổng tiền = 150.000 VNĐ`, `Tiền cọc yêu cầu = 50.000 VNĐ`.
3. **Bước 2 - Chọn Barber**: Khách hàng chọn một thợ cắt tóc cụ thể trong danh sách thợ của chi nhánh, hoặc chọn option **"Để hệ thống tự chọn thợ phù hợp"** (Any Barber).
4. **Bước 3 - Chọn ngày & Khung giờ (`Slot Selection`)**: Khách hàng chọn ngày (trong vòng 7 - 14 ngày tới). Hệ thống gọi API `GET /api/bookings/available-slots` để kiểm tra các khung giờ còn trống của thợ đó và hiển thị lên giao diện (các slot đã có người đặt sẽ bị làm mờ/disabled).
5. Khách hàng bấm chọn một khung giờ trống (Ví dụ: 14:00 - 15:15) và nhấn **"Tiếp tục thanh toán cọc"**.
6. **Bước 4 - Khóa slot & Tạo booking tạm thời**: Hệ thống tạo một bản ghi `bookings` với trạng thái `status = 'Pending Payment'` và thực hiện **Khóa mềm (`Slot Locking`)** khung giờ 14:00 - 15:15 của Barber đó trong thời gian 10 phút để chờ khách thanh toán.
7. Khách hàng chuyển sang trang thanh toán (`UC_KH_10`), chọn hình thức quét mã QR Banking và hoàn tất chuyển khoản tiền cọc.
8. Hệ thống nhận webhook xác nhận thanh toán thành công, cập nhật trạng thái lịch hẹn thành `Confirmed` (hoặc `Pending Confirmation`), đồng thời gửi thông báo đến Khách hàng và Barber.

#### 5.1.5 Luồng sự kiện thay thế / Ngoại lệ (Alternative & Exception Flows)
- **4.a Khung giờ vừa bị khách khác đặt trước (Race Condition)**: Tại thời điểm khách hàng bấm nút "Tiếp tục" ở bước 5, nếu có một khách hàng khác vừa nhanh tay thanh toán xong hoặc giữ slot đó trước vài giây, API `POST /api/bookings` trả về lỗi `409 Conflict`. Giao diện hiển thị thông báo: *"Khung giờ bạn chọn vừa có khách hàng khác đặt trước. Vui lòng chọn khung giờ khác!"* và tự động tải lại danh sách slot.
- **6.a Khách hàng quá thời hạn thanh toán cọc (Timeout)**: Sau 10 phút kể từ lúc khóa slot mà hệ thống chưa nhận được thanh toán, Cron Job / Background Task tự động hủy bản ghi booking tạm thời (`status -> 'Expired/Cancelled'`) và giải phóng slot về trạng thái trống để người khác đặt.
- **2.a Barber đã kín lịch trong ngày**: Nếu Barber được chọn không còn slot nào có đủ `75 phút` liên tục trong ngày, hệ thống hiển thị: *"Barber này đã kín lịch vào ngày bạn chọn. Bạn có muốn đổi sang ngày khác hoặc chọn Barber khác không?"*.

#### 5.1.6 Hậu điều kiện
- Bản ghi lịch hẹn mới được tạo chính xác trong bảng `bookings` (`booking_id`, `user_id`, `barber_id`, `start_time`, `end_time`, `total_price`, `deposit_amount`, `status = 'Confirmed'`).
- Chi tiết các dịch vụ đã chọn được ghi vào bảng `booking_services`.
- Khung giờ của Barber tại bảng `barber_schedules` được đánh dấu bị chiếm dụng trong thời khoảng `[start_time, end_time]`.

#### 5.1.7 Dữ liệu liên quan (Database Entities)
- `users` (Khách hàng đặt lịch)
- `barbers` & `employees` (Thợ thực hiện)
- `services` & `service_categories` (Dịch vụ được chọn)
- `bookings` (Bảng trung tâm lưu trữ thông tin lịch hẹn)
- `booking_services` (Bảng chi tiết dịch vụ của lịch hẹn)
- `barber_schedules` (Lịch làm việc và tình trạng slot của thợ)
- `payments` (Lịch sử thanh toán cọc)
- `booking_status_logs` (Ghi nhận log: Ai đặt, thời gian nào, trạng thái gì)

#### 5.1.8 API dự kiến (RESTful Endpoints)
- `GET /api/services?category_id={id}&status=Active`: Lấy danh sách dịch vụ.
- `GET /api/barbers?branch_id={id}&status=Active`: Lấy danh sách thợ cắt tóc.
- `GET /api/bookings/available-slots?barber_id={id}&date={YYYY-MM-DD}&total_duration={minutes}`: Tính toán và trả về danh sách khung giờ trống hợp lệ.
- `POST /api/bookings`: Tạo lịch hẹn mới và khóa slot tạm thời.
- `GET /api/bookings/{id}`: Xem chi tiết thông tin lịch hẹn vừa tạo.

#### 5.1.9 Khó khăn & Thách thức khi phát triển (Technical Challenges & Solutions)
1. **Bài toán Tranh chấp đồng thời (Concurrency & Race Condition)**:  
   *Vấn đề*: Khi tiệm vào giờ cao điểm hoặc khuyến mãi lớn, 2 khách hàng có thể cùng nhìn thấy slot `14:00` đang trống và cùng bấm đặt cùng một mili-giây. Nếu code truy vấn theo luồng tuần tự (`SELECT check rảnh` -> `IF rảnh THEN INSERT`), cả 2 sẽ cùng lọt qua bước check và gây ra lỗi trùng lịch (Double Booking).  
   *Giải pháp*: Sử dụng **Database Transaction** kết hợp với **Row-Level Lock (`SELECT ... FOR UPDATE`)** hoặc cơ chế **Distributed Lock bằng Redis**. Khi Transaction 1 đang giữ lock trên slot `[14:00 - 15:15]` của Barber A để kiểm tra và chèn dữ liệu, Transaction 2 phải chờ hoặc bị từ chối ngay lập tức với mã lỗi `409 Conflict`.
2. **Thuật toán tính toán khe thời gian trống động (Dynamic Slot Allocation Algorithm)**:  
   *Vấn đề*: Khách A đặt dịch vụ 45 phút, Khách B đặt dịch vụ 90 phút. Slot làm việc của thợ chia theo ca lớn (Ví dụ: 08:30 - 12:00). Việc tính ra các điểm bắt đầu hợp lệ (`Available Start Times`) sao cho không bị gối đầu lên lịch hẹn cũ hoặc vượt ra ngoài ca làm việc đòi hỏi thuật toán xử lý chính xác và tối ưu thời gian chạy (`O(n log n)`).  
   *Giải pháp*: Lấy toàn bộ khoảng thời gian ca làm việc (`Shift Interval`), trừ đi các khoảng thời gian đã bị đặt (`Booked Intervals`), sau đó duyệt qua các khe hở còn lại (`Free Intervals`). Chỉ những khe hở nào có độ dài **`≥ total_duration`** mới được băm nhỏ thành các slot gợi ý cho khách.

---

### 5.2 Chức năng AI Gợi ý kiểu tóc (`UC_KH_07`)

#### 5.2.1 Mục đích
Ứng dụng trí tuệ nhân tạo để phân tích đường nét hình thái khuôn mặt của khách hàng từ ảnh chụp, từ đó tư vấn khách quan và đề xuất các kiểu tóc thịnh hành phù hợp nhất giúp che khuyết điểm và tôn lên đường nét khuôn mặt.

#### 5.2.2 Người sử dụng
Khách hàng (Customer).

#### 5.2.3 Tiền điều kiện
- Khách hàng tải lên file ảnh chân dung hợp lệ (`.jpg`, `.png`, `.webp`, dung lượng **`≤ 5 MB`**), khuôn mặt nhìn thẳng, đủ ánh sáng và không bị che khuất quá 30% diện tích.
- Bảng `hairstyles` trong hệ thống đã được Admin gán nhãn (`face_shape_tags`) đầy đủ cho từng kiểu khuôn mặt (Round, Square, Oval, Oblong, Diamond...).

#### 5.2.4 Luồng sự kiện chính
1. Khách hàng truy cập trang Tư vấn AI (`/ai-recommendation`).
2. Khách hàng nhấn **"Tải ảnh khuôn mặt"** hoặc mở camera chụp trực tiếp từ điện thoại.
3. Hệ thống kiểm tra sơ bộ định dạng và kích thước file ở phía Client (Frontend Validation).
4. Khách hàng nhấn **"Phân tích ngay"**. Frontend gửi HTTP POST Request chứa file ảnh dưới dạng `FormData` đến API `POST /api/ai/analyze-face`.
5. Backend tiếp nhận file, lưu trữ vào Cloud Storage (AWS S3 / Cloudinary) và gửi URL ảnh sang **AI Processing Service / Microservice (Python FastAPI / OpenCV / Dlib / MediaPipe / Deep Learning Model)**.
6. AI Engine thực hiện phát hiện khuôn mặt (Face Detection), trích xuất 68 hoặc 468 điểm mốc khuôn mặt (Facial Landmarks) để đo tỷ lệ chiều dài, chiều rộng gò má, xương hàm và trán để phân loại khuôn mặt vào 1 trong các nhóm chuẩn (Ví dụ: `Face Shape = 'Oval' (Mặt trái xoan)`, độ tin cậy `Confidence Score = 94.5%`).
7. Backend nhận kết quả từ AI, lưu lịch sử phân tích vào bảng `face_analyses`, sau đó thực hiện truy vấn mapping vào bảng `hairstyles`:
   ```sql
   SELECT * FROM hairstyles WHERE face_shape_tags LIKE '%Oval%' AND status = 'Active' ORDER BY popularity_score DESC LIMIT 6
   ```
8. Hệ thống trả kết quả về cho Frontend. Màn hình hiển thị:
   - Ảnh khuôn mặt khách hàng kèm khung phác thảo Landmark AI và kết luận: *"Khuôn mặt của bạn là: **Mặt Trái Xoan (Oval)** - Độ chính xác: 94.5%"*.
   - Danh sách 6 kiểu tóc gợi ý (Ví dụ: *Textured Crop, Side Part 7/3, Modern Pompadour...*) kèm hình ảnh minh họa chất lượng cao từ `hairstyle_images`.
9. Khách hàng click vào một kiểu tóc để xem chi tiết mô tả, các Barber có thế mạnh cắt kiểu này và bấm **"Đặt lịch ngay với mẫu tóc này"** (dữ liệu mẫu tóc được tự động bind vào form đặt lịch).

#### 5.2.5 Luồng sự kiện thay thế / Ngoại lệ
- **3.a File ảnh không phải khuôn mặt hoặc ảnh quá mờ**: Nếu AI Engine không phát hiện được điểm mốc khuôn mặt nào (`Faces Detected = 0`), API trả về lỗi `422 Unprocessable Entity`. Giao diện hiển thị cảnh báo: *"Hệ thống không nhận diện được khuôn mặt trong ảnh. Vui lòng chọn ảnh chụp thẳng rõ mặt, không đeo kính râm hoặc khẩu trang!"*.
- **5.a AI Service bị quá tải hoặc Timeout**: Nếu microservice AI không phản hồi sau **15 giây**, Backend thực hiện Fallback graceful: Trả về danh sách mẫu tóc phổ biến nhất chung cho mọi khuôn mặt (`Top Trending Hairstyles`) kèm thông báo: *"Hệ thống phân tích AI đang bận, dưới đây là các mẫu tóc thịnh hành nhất hiện nay để bạn tham khảo!"*.

#### 5.2.6 Hậu điều kiện
- Kết quả phân tích được lưu vào bảng `face_analyses` (`analysis_id`, `user_id`, `image_url`, `detected_shape = 'Oval'`, `confidence_score = 94.5`, `created_at`).
- Khách hàng có thể tra cứu lại các mẫu tóc AI đã gợi ý trong trang cá nhân.

#### 5.2.7 Dữ liệu liên quan
- `face_analyses` (Lịch sử phân tích AI của user)
- `hairstyles` (Kho dữ liệu kiểu tóc)
- `hairstyle_images` (Hình ảnh thực tế và ảnh PNG tách nền của kiểu tóc)
- `users` (Khách hàng thực hiện)

#### 5.2.8 API dự kiến
- `POST /api/ai/analyze-face`: Nhận file ảnh `multipart/form-data`, trả về cấu trúc khuôn mặt và danh sách mẫu tóc gợi ý.
- `GET /api/hairstyles?face_shape={shape}&limit=10`: Lấy danh sách mẫu tóc theo loại khuôn mặt.
- `POST /api/hairstyles/favorites`: Lưu mẫu tóc vào danh sách yêu thích.

#### 5.2.9 Khó khăn & Thách thức khi phát triển
1. **Độ trễ xử lý AI (Latency & Performance)**: Xử lý ảnh và chạy mô hình Deep Learning có thể tốn **2 - 5 giây**. Nếu xử lý đồng bộ trực tiếp trên Main Node.js Server sẽ gây chặn luồng Event Loop (`Blocking Event Loop`).  
   *Giải pháp*: Tách hoàn toàn AI Engine thành một Service độc lập chạy bằng Python (FastAPI/Flask) trên máy chủ GPU hoặc CPU tối ưu hóa, giao tiếp với Node.js Backend qua REST API nội bộ hoặc gRPC. Dùng hiệu ứng Skeleton Loading đẹp mắt ở Frontend để giữ chân người dùng trong **2 giây** chờ đợi.
2. **Độ chính xác của nhận diện (Model Accuracy in Extreme Conditions)**: Ảnh chụp bị nghiêng góc **45°**, ánh sáng yếu hoặc khách tóc dài che hàm sẽ làm sai lệch tỷ lệ đo Landmark.  
   *Giải pháp*: Áp dụng thuật toán chuẩn hóa góc xoay khuôn mặt (`Face Alignment & Pose Estimation`) trước khi đo tỷ lệ, đồng thời trả về điểm tin cậy `Confidence Score`. Nếu điểm tin cậy **`< 70%`**, yêu cầu người dùng chụp lại ảnh thẳng hơn.

---

### 5.3 Chức năng Thanh toán hóa đơn & POS tại quầy (`UC_LT_05`)

#### 5.3.1 Mục đích
Cho phép Lễ tân kiểm tra toàn bộ chi phí thực tế của buổi cắt tóc, bổ sung/loại bỏ dịch vụ theo thực tế phục vụ, áp mã giảm giá, khấu trừ tiền đặt cọc và hoàn tất quy trình thu tiền một cách minh bạch, chính xác tuyệt đối.

#### 5.3.2 Người sử dụng
Lễ tân (Receptionist), Quản trị viên (Admin).

#### 5.3.3 Tiền điều kiện
- Lễ tân đăng nhập hợp lệ (`role = 'receptionist'`).
- Lịch hẹn của khách hàng đang ở trạng thái `In Progress` hoặc Barber vừa bấm `Completed`.
- Bản ghi `invoices` đã được khởi tạo liên kết `1:1` với `bookings`.

#### 5.3.4 Luồng sự kiện chính
1. Lễ tân truy cập màn hình POS / Thanh toán tại quầy (`/receptionist/pos`).
2. Lễ tân tìm kiếm lịch hẹn theo Tên khách, SĐT hoặc chọn từ thẻ lịch hẹn đang hiển thị trên màn hình.
3. **Bước 1 - Rà soát hóa đơn (`Invoice Review`)**: Màn hình hiển thị chi tiết:
   - Tên khách hàng: `Nguyễn Văn A - 0987654321`.
   - Barber thực hiện: `Master Trần Mạnh Ánh`.
   - Danh sách dịch vụ trong đơn (`invoice_details`): Cắt tóc (100k) + Uốn lạnh (250k).
   - Tổng tiền dịch vụ ban đầu: `350.000 VNĐ`.
4. **Bước 2 - Khấu trừ cọc & Áp Voucher**:
   - Hệ thống tự động kiểm tra bảng `payments` và trừ đi Tiền đặt cọc khách đã thanh toán lúc đặt lịch (`50.000 VNĐ`).
   - Lễ tân hỏi khách có mã Voucher khuyến mãi không. Khách đọc mã `DISCOUNT20`, Lễ tân nhập vào ô Voucher. Hệ thống kiểm tra hợp lệ và trừ thêm `20.000 VNĐ`.
   - Hệ thống hiển thị số tiền cuối cùng khách cần thanh toán:  
     `Số tiền cần thu = 350.000 - 50.000 (Cọc) - 20.000 (Voucher) = 280.000 VNĐ`
5. **Bước 3 - Chọn phương thức thu tiền**:
   - Nếu khách trả **Tiền mặt (Cash)**: Lễ tân nhận tiền, nhập số tiền khách đưa (`300.000`), hệ thống tự tính tiền thừa thối lại (`20.000`). Lễ tân bấm **"Xác nhận thanh toán"**.
   - Nếu khách trả **Chuyển khoản QR Banking**: Lễ tân bấm "Tạo mã QR hóa đơn". Hệ thống sinh ra mã VietQR động chứa chính xác số tiền `280.000 VNĐ` và nội dung `VFB BILL #1024`. Khách quét mã, hệ thống tự động nhận webhook báo có tiền và thông báo "Thanh toán thành công" trên màn hình Lễ tân.
6. **Bước 4 - Hoàn tất & In biên lai (`Receipt Printing`)**:
   - Hệ thống cập nhật bảng `invoices` (`status = 'Paid'`, `paid_amount = 280000`, `payment_method = 'Cash/QR'`).
   - Trạng thái `bookings` được chuyển thành `Completed & Paid`.
   - Hệ thống kích hoạt lệnh in ra máy in nhiệt tại quầy (hoặc gửi hóa đơn điện tử qua Email/SMS cho khách), đồng thời lưu nhận doanh thu vào Dashboard Admin.

#### 5.3.5 Luồng sự kiện thay thế / Ngoại lệ
- **4.a Mã Voucher không hợp lệ hoặc hết hạn**: API `POST /api/vouchers/apply` trả về lỗi và thông báo chi tiết: *"Mã DISCOUNT20 đã hết số lượng sử dụng hoặc không áp dụng cho đơn dưới 400k"*. Lễ tân loại bỏ mã để tính theo giá gốc.
- **5.a Lỗi kết nối mạng khi khách quét QR Banking**: Khách đã chuyển tiền bị trừ tài khoản nhưng hệ thống chưa nhận được Webhook do nghẽn mạng ngân hàng. Lễ tân kiểm tra hình thức sao kê trên app ngân hàng của tiệm, nếu đã nhận đủ tiền thì có quyền bấm nút **"Duyệt thanh toán thủ công (Force Confirm)"** (thao tác này được ghi log kiểm toán dành cho Admin rà soát).

#### 5.3.6 Hậu điều kiện
- Hóa đơn `invoices` chuyển sang trạng thái `Paid`.
- Bản ghi `vouchers` được giảm số lượng `usage_count = usage_count + 1`.
- Khách hàng có thể viết đánh giá cho buổi cắt tóc vừa hoàn thành.

#### 5.3.7 Dữ liệu liên quan
- `invoices` & `invoice_details` (Hóa đơn và chi tiết dòng hóa đơn)
- `bookings` & `booking_services` (Lịch hẹn gốc)
- `payments` (Lịch sử thanh toán & cọc)
- `vouchers` (Mã giảm giá)
- `users` & `employees` (Khách hàng & Lễ tân thực hiện)

#### 5.3.8 API dự kiến
- `GET /api/invoices/by-booking/{booking_id}`: Lấy chi tiết hóa đơn cần thanh toán.
- `POST /api/vouchers/apply`: Kiểm tra và áp dụng mã voucher cho hóa đơn.
- `POST /api/invoices/{id}/checkout`: Xác nhận hoàn tất thanh toán (chứa phương thức, số tiền thu, voucher áp dụng).
- `POST /api/payments/qr-generate`: Sinh mã QR động cho hóa đơn.

#### 5.3.9 Khó khăn & Thách thức khi phát triển
1. **Tính toàn vẹn kế toán & Sai lệch làm tròn số (Accounting Integrity & Precision)**: Các thao tác cộng trừ tiền cọc, giảm giá phần trăm (`%`), thuế VAT (nếu có) có thể dẫn đến số lẻ nhầm lẫn.  
   *Giải pháp*: Toàn bộ các trường tiền tệ trong Database (`total_price`, `deposit_amount`, `discount_amount`, `final_amount`) bắt buộc sử dụng kiểu dữ liệu `DECIMAL(12, 2)` hoặc `INTEGER` (lưu theo đơn vị nhỏ nhất là Đồng/Cents), tuyệt đối không dùng kiểu `FLOAT` hoặc `DOUBLE` để tránh lỗi làm tròn dấu phẩy động (`Floating-point accuracy issue`).
2. **Đồng bộ trạng thái hóa đơn khi có nhiều Lễ tân thao tác đồng thời**: Nếu 2 Lễ tân cùng mở hóa đơn #1024 và cùng bấm xác nhận thanh toán, có thể bị nhân đôi doanh thu hoặc lỗi ghi đè.  
   *Giải pháp*: Sử dụng **Optimistic Locking (`version` field)** trên bảng `invoices`. Khi Lễ tân A thanh toán xong (`version` tăng từ 1 lên 2), thao tác của Lễ tân B sẽ bị từ chối với lỗi *"Hóa đơn này đã được thanh toán bởi nhân viên khác trước đó!"*.

---

### 5.4 Chức năng Quản lý lịch làm việc Barber (`UC_BB_06`)

#### 5.4.1 Mục đích
Cho phép Thợ cắt tóc chủ động xem lịch trình được phân công, đăng ký ca làm mong muốn, gửi yêu cầu xin nghỉ phép hoặc đổi ca với thợ khác, đồng thời có thể bấm trạng thái "Bận đột xuất" để tạm ngưng nhận lịch khi gặp sự cố cá nhân.

#### 5.4.2 Người sử dụng
Thợ cắt tóc (Barber), Quản trị viên / Quản lý (Admin/Manager).

#### 5.4.3 Tiền điều kiện
- Barber đăng nhập hợp lệ (`role = 'barber'`).
- Bảng `barber_schedules` đã được cấu hình các khung ca làm việc chuẩn của cửa hàng (Ca Sáng: 08:30 - 14:00, Ca Chiều: 14:00 - 20:00...).

#### 5.4.4 Luồng sự kiện chính
1. Barber truy cập màn hình Lịch làm việc (`/barber/schedules`).
2. Màn hình hiển thị dạng Lịch tuần (`Weekly Calendar View`) với màu sắc phân rõ:  
   - 🟢 **Màu xanh**: Khung giờ đang rảnh, sẵn sàng nhận khách.  
   - 🔴 **Màu đỏ**: Khung giờ đã có khách đặt (`Booked`).  
   - 🟡 **Màu vàng**: Ca đăng ký đang chờ Admin duyệt hoặc đang xin nghỉ.  
   - ⚪ **Màu xám**: Ngoài giờ làm việc hoặc ca nghỉ.
3. **Luồng Đăng ký ca làm (`Shift Registration`)**: Barber bấm vào nút "Đăng ký lịch tuần tới", tích chọn các ca muốn làm và nhấn gửi. Yêu cầu chuyển đến Admin (`status = 'Pending Approval'`).
4. **Luồng Xin nghỉ / Đổi ca (`Leave & Shift Exchange Request`)**:
   - Barber chọn một ca làm việc trong tương lai mà mình đã được duyệt.
   - Bấm nút **"Xin nghỉ / Đổi ca"**.
   - Hệ thống hiển thị Form: Nhập lý do (Ốm, việc gia đình...) và chọn loại yêu cầu: *Xin nghỉ hẳn* hoặc *Đổi ca với Barber khác (chọn tên thợ B trong danh sách thợ rảnh ca đó)*.
   - Hệ thống tự động rà soát bảng `bookings`: Kiểm tra xem trong ca làm việc xin nghỉ đó, Barber này **đã có khách đặt trước chưa**.
   - Nếu **chưa có khách đặt**, hệ thống tạo bản ghi yêu cầu nghỉ phép và gửi thông báo cho Admin phê duyệt. Khi Admin duyệt, slot của Barber tự động đóng lại (`Is_Available = false`).

#### 5.4.5 Luồng sự kiện thay thế / Ngoại lệ
- **4.a Barber xin nghỉ vào ca làm việc ĐÃ CÓ KHÁCH ĐẶT (`Existing Bookings Violation`)**: Nếu trong ca xin nghỉ đã có 2 khách hàng đặt lịch cắt tóc trước (`Confirmed Bookings > 0`), hệ thống hiển thị cảnh báo: *"Bạn đang có 2 lịch hẹn với khách hàng trong ca này (14:30 và 16:00). Bạn không thể tự động xin nghỉ. Vui lòng liên hệ Lễ tân/Admin để điều chuyển khách hàng cho thợ khác trước khi xin nghỉ!"*.
- **4.b Barber bấm trạng thái "Bận đột xuất (`Temporary Busy / Break`)"**: Trong giờ làm việc, nếu thợ cần nghỉ giữa giờ **15 - 30 phút** (ăn cơm, nghỉ ngơi), thợ có quyền bấm nút **"Nghỉ giải lao 30 phút"**. Hệ thống tự động khóa ngay các slot trống trong 30 phút kế tiếp để ngăn khách hoặc Lễ tân gán thêm lịch.

#### 5.4.6 Hậu điều kiện
- Cập nhật trạng thái lịch làm việc trong bảng `barber_schedules`.
- Đồng bộ lập tức trạng thái rảnh/bận sang API tìm kiếm slot trống (`/available-slots`) của Khách hàng.

#### 5.4.7 Dữ liệu liên quan
- `barber_schedules` (Bảng lưu ca làm việc và trạng thái slot)
- `barbers` & `employees` (Hồ sơ thợ cắt tóc)
- `bookings` (Kiểm tra ràng buộc lịch hẹn thực tế)
- `notifications` (Thông báo phê duyệt ca làm/xin nghỉ)

#### 5.4.8 API dự kiến
- `GET /api/barber-schedules/my-schedule?week={YYYY-Www}`: Lấy lịch làm việc của bản thân theo tuần.
- `POST /api/barber-schedules/leave-request`: Gửi yêu cầu xin nghỉ phép / đổi ca.
- `PATCH /api/barber-schedules/quick-break`: Kích hoạt/Tắt trạng thái nghỉ giải lao khẩn cấp.

#### 5.4.9 Khó khăn & Thách thức khi phát triển
1. **Kiểm tra xung đột lịch liền mạch (Seamless Schedule Conflict Checking)**: Việc cho phép đổi ca giữa Barber A và Barber B đòi hỏi phải kiểm tra đồng thời cả 2 chiều: Thợ A có vướng khách trong ca muốn đổi không, và Thợ B có bị trùng ca làm khác trong khung giờ đó không.  
   *Giải pháp*: Viết một hàm Service `checkShiftTransferEligibility(barberA_id, barberB_id, shift_time)` rà soát cả bảng `barber_schedules` và `bookings` của cả 2 nhân sự trong một Transaction trước khi cho phép tạo Request.

---

## 6. USER STORY TOÀN HỆ THỐNG

Dưới đây là danh sách tổng hợp các **User Stories** được thiết kế chuẩn xác theo phương pháp Agile/Scrum, bao phủ trọn vẹn mọi nghiệp vụ từ cơ bản đến phức tạp của hệ thống:

```markdown
### 🧑‍💼 KHÁCH HÀNG (CUSTOMER USER STORIES)
- US-KH-01: As a Customer, I want to register and login using my Email/Password, So that I can securely access my personal account and manage my profile.
- US-KH-02: As a Customer, I want to upload my portrait photo to the AI Recommendation tool, So that the AI can analyze my facial shape and suggest the most flattering hairstyles for me.
- US-KH-03: As a Customer, I want to browse a comprehensive list of Barbers along with their experience, real portfolio images, and average star ratings, So that I can choose a reliable stylist I trust.
- US-KH-04: As a Customer, I want to view detailed haircut services with transparent prices and exact duration estimates, So that I know exactly what I will get and how much it costs.
- US-KH-05: As a Customer, I want to select multiple services, pick a specific Barber, and see real-time available time slots, So that I can book a convenient appointment without overlapping schedules.
- US-KH-06: As a Customer, I want to pay a booking deposit securely online via QR Banking, So that my selected time slot is instantly reserved and confirmed.
- US-KH-07: As a Customer, I want to cancel my booking online at least 2 hours in advance, So that I can free up my schedule and receive an automated refund according to store policy.
- US-KH-08: As a Customer, I want to view my complete booking history with status indicators, So that I can track my past haircuts and rebook my favorite services effortlessly.
- US-KH-09: As a Customer, I want to rate my Barber from 1 to 5 stars and leave written feedback after my haircut is completed, So that I can share my experience and help other customers make informed decisions.
- US-KH-10: As a Customer, I want to save cool hairstyles to my "Favorites" gallery, So that I can show them directly to my Barber when I arrive at the shop.

### ✂️ THỢ CẮT TÓC (BARBER USER STORIES)
- US-BB-01: As a Barber, I want to view a daily dashboard showing all my assigned bookings and customer details, So that I can prepare my tools and manage my time effectively.
- US-BB-02: As a Barber, I want to confirm or reject newly assigned booking requests with clear status updates, So that customers are promptly informed of their appointment status.
- US-BB-03: As a Barber, I want to update the status of a booking to "In Progress" and "Completed", So that the Receptionist and system know exactly when the customer is being served and finished.
- US-BB-04: As a Barber, I want to upload high-quality pictures of my actual haircuts to my personal Hairstyle Gallery, So that I can showcase my professional skills and attract more clients.
- US-BB-05: As a Barber, I want to check my weekly shift schedule, submit leave requests, or initiate shift swaps with colleagues, So that I can balance my personal life and work commitments seamlessly.
- US-BB-06: As a Barber, I want to view all customer reviews and average star ratings assigned to me (in read-only mode), So that I can understand client feedback and continuously improve my craft.

### 🖥️ LỄ TÂN (RECEPTIONIST USER STORIES)
- US-LT-01: As a Receptionist, I want to view all daily store bookings, search customers by phone number, and perform quick check-ins, So that walk-in operations and client greetings are smooth and professional.
- US-LT-02: As a Receptionist, I want to create fast walk-in bookings at the front desk for clients without prior reservations, So that idle Barbers are immediately assigned and walk-in revenue is captured.
- US-LT-03: As a Receptionist, I want to monitor real-time service execution statuses across all salon chairs, So that I can reassign Barbers immediately if any schedule bottlenecks or delays occur.
- US-LT-04: As a Receptionist, I want to add extra services (e.g., hair washing, beard styling) to an ongoing booking at the front desk, So that upselling is accurately recorded on the final invoice.
- US-LT-05: As a Receptionist, I want to generate final checkout invoices that automatically deduct deposits and apply discount vouchers, So that payment processing (via Cash or dynamic QR codes) is 100% accurate.

### 🛡️ QUẢN TRỊ VIÊN (ADMIN / MANAGER USER STORIES)
- US-AD-01: As an Admin, I want full CRUD control over all system users (Customers, Barbers, Receptionists) and their access roles, So that system security and operational governance are strictly maintained.
- US-AD-02: As an Admin, I want to manage store services, pricing tiers, duration settings, and active statuses, So that the salon catalog is always up-to-date across the website.
- US-AD-03: As an Admin, I want to manage the master Hairstyle Gallery and configure AI mapping rules (face shape tags), So that our AI Recommendation engine provides accurate and trendy results.
- US-AD-04: As an Admin, I want to view comprehensive visual analytics dashboards displaying revenue trends, top-performing Barbers, and peak booking hours, So that I can make data-driven business decisions.
- US-AD-05: As an Admin, I want to audit all financial invoices, track deposit statuses, and export detailed revenue reports to Excel/PDF, So that accounting reconciliation and tax reporting are effortless.
- US-AD-06: As an Admin, I want to moderate all customer reviews, reply to feedback, and hide/delete abusive or spam comments, So that our brand reputation and community standards are protected.
- US-AD-07: As an Admin, I want to create and configure promotional discount vouchers with specific usage limits and expiration dates, So that we can run marketing campaigns to boost customer loyalty.
```

---

## 7. BUSINESS RULES (QUY TẮC NGHIỆP VỤ)

Toàn bộ các quy tắc ràng buộc nghiệp vụ dưới đây bắt buộc phải được kiểm tra (Validate) nghiêm ngặt ở cả **2 tầng**: **Frontend (Client-side Form Validation)** và **Backend (Server-side Logic & Database Constraints)**.

```mermaid
flowchart TD
    Start["Yêu cầu thao tác từ Client"] --> V1{"1. Validate định dạng &<br>Quy tắc cơ bản Frontend"}
    V1 -- "Không hợp lệ" --> E1["Hiển thị lỗi ngay trên Form UI"]
    V1 -- "Hợp lệ" --> V2{"2. Validate nghiệp vụ Backend<br>& Kiểm tra ràng buộc DB"}
    V2 -- "Vi phạm Business Rule" --> E2["Trả về HTTP 4xx Error & Message"]
    V2 -- "Hợp lệ" --> Success["Thực thi Transaction & Lưu DB"]
```

### 7.1 Quy tắc về Tài khoản & Phân quyền (Account & Authorization Rules)
1. **BR-AUTH-01 (Duy nhất thông tin định danh)**: Địa chỉ Email và Số điện thoại (`phone_number`) phải là **duy nhất (`UNIQUE`)** trên toàn bộ hệ thống (`users`). Không được phép có 2 tài khoản sử dụng chung 1 số điện thoại hoặc 1 email.
2. **BR-AUTH-02 (Quyền truy cập Role-Based)**:  
   - Tài khoản `customer` tuyệt đối không được truy cập các đường dẫn `/admin/*`, `/barber/*`, `/receptionist/*`.
   - Tài khoản `barber` chỉ nhìn thấy lịch làm việc, lịch hẹn và review **của chính cá nhân mình (`WHERE barber_id = req.user.barber_id`)**, không xem được thông tin lương hay doanh thu của thợ khác.
   - Tài khoản `receptionist` chỉ thực hiện thao tác POS và điều phối lịch hẹn trong phạm vi chi nhánh được phân công.
3. **BR-AUTH-03 (Khóa tài khoản vi phạm)**: Nếu tài khoản khách hàng có hành vi đặt lịch ảo rồi bỏ cọc (No-show) liên tiếp **3 lần trong 30 ngày**, hệ thống tự động cập nhật trạng thái `is_blocked = true` và từ chối cho phép đặt lịch trực tuyến.

### 7.2 Quy tắc về Đặt lịch & Khóa khung giờ (Booking & Scheduling Rules)
4. **BR-BOOK-01 (Thời gian đặt lịch hợp lệ)**:  
   - Khách hàng không được phép đặt lịch hẹn trong thời gian **quá khứ (`start_time < CURRENT_TIMESTAMP`)**.
   - Lịch hẹn phải được đặt trước thời điểm hiện tại **tối thiểu 30 phút** (Ví dụ: Bây giờ là 13:00 thì chỉ được đặt các slot từ 13:30 trở đi).
   - Chỉ cho phép đặt lịch trước tối đa trong phạm vi **14 ngày tới** để giữ ổn định lịch biểu của thợ.
5. **BR-BOOK-02 (Chống trùng lặp khung giờ - Anti-Double Booking)**:  
   - Tại bất kỳ thời điểm nào, một Barber không thể phục vụ 2 lịch hẹn có khoảng thời gian `[start_time, end_time]` bị giao nhau (`Overlapping`).
   - Công thức kiểm tra trùng lịch trong DB:  
     ```sql
     SELECT COUNT(*) FROM bookings WHERE barber_id = :barber AND status NOT IN ('Cancelled', 'Rejected') AND start_time < :new_end AND end_time > :new_start
     ```
     Nếu kết quả **`> 0`**, từ chối tạo lịch hẹn ngay lập tức.
6. **BR-BOOK-03 (Quy định Hủy lịch & Hoàn tiền cọc)**:  
   - Khách hàng có quyền tự hủy lịch trực tuyến trên Web nếu thời gian hiện tại cách thời gian cắt tóc (`start_time`) **`≥ 2` giờ đồng hồ**. Khi đủ điều kiện này, tiền đặt cọc được tự động hoàn lại qua ví hoặc tài khoản ngân hàng (`Refund Approved`).
   - Nếu khách hàng hủy lịch **`< 2` giờ** trước giờ cắt, hệ thống vẫn cho phép hủy nhưng **không hoàn lại tiền cọc (`Deposit Forfeited`)** để bù đắp chi phí giữ chỗ cho thợ.
7. **BR-BOOK-04 (Xác nhận lịch của Barber)**: Barber chỉ được phép nhấn xác nhận (`Confirm`) hoặc từ chối (`Reject`) đối với các lịch hẹn đang ở trạng thái `Pending Confirmation` và được gán cho chính mình.

### 7.3 Quy tắc về Thanh toán & Hóa đơn (Payment & POS Rules)
8. **BR-POS-01 (Khấu trừ cọc tự động)**: Khi Lễ tân mở hóa đơn thanh toán tại quầy (`invoices`), hệ thống **bắt buộc phải tự động truy xuất và trừ số tiền đặt cọc (`deposit_amount`)** đã đóng trước đó từ bảng `bookings`. Không cho phép Lễ tân tự nhập tay hoặc sửa đổi số tiền cọc để tránh gian lận thu khống tiền của khách.
9. **BR-POS-02 (Áp dụng Voucher hợp lệ)**:  
   - Mỗi hóa đơn chỉ được áp dụng **tối đa 01 mã Voucher giảm giá**.
   - Mã Voucher phải đảm bảo: Còn hạn sử dụng (`expiry_date >= CURDATE()`), số lượng sử dụng chưa hết (`usage_count < max_quantity`), và tổng tiền đơn hàng phải lớn hơn hoặc bằng điều kiện áp dụng (`total_price >= min_order_value`).
10. **BR-POS-03 (Chỉ xuất hóa đơn cho dịch vụ hoàn thành)**: Bảng chi tiết hóa đơn (`invoice_details`) chỉ ghi nhận và tính tiền cho các `booking_services` có trạng thái thực tế là `Completed`. Nếu có dịch vụ bị hủy giữa chừng (`Cancelled`), hệ thống tự động loại ra khỏi hóa đơn cuối cùng.

### 7.4 Quy tắc về Đánh giá & AI Data (Review & AI Rules)
11. **BR-REV-01 (Điều kiện được phép Review)**: Khách hàng chỉ có thể gửi đánh giá số sao (1-5 sao) và bình luận khi lịch hẹn đó đã đạt trạng thái **Hoàn thành và Đã thanh toán (`Completed & Paid`)**. Mỗi bản ghi `bookings` chỉ được phép tạo **01 bài Review duy nhất (`UNIQUE(booking_id)`)**.
12. **BR-REV-02 (Tính bất biến của Review thợ)**: Thợ cắt tóc (Barber) và Lễ tân **tuyệt đối không có quyền chỉnh sửa, che giấu hay xóa** các phản hồi đánh giá từ khách hàng. Chỉ có Admin/Manager mới có quyền can thiệp ẩn/xóa trong trường hợp review chứa ngôn từ thô tục, xúc phạm hoặc quảng cáo sai lệch.
13. **BR-AI-01 (Định dạng ảnh khuôn mặt AI)**: Chức năng AI Recommendation chỉ chấp nhận các định dạng ảnh raster tĩnh: `.jpg`, `.jpeg`, `.png`, `.webp`. Từ chối các định dạng file lạ (`.pdf`, `.zip`, `.gif`, `.mp4`). Kích thước file tối đa không vượt quá **5 MB**.
14. **BR-SYS-01 (Ràng buộc Xóa mềm - Soft Delete Protection)**:  
    - Nếu một Dịch vụ (`services`), Thợ cắt tóc (`barbers`) hoặc Khách hàng (`users`) đã từng có dữ liệu phát sinh lịch hẹn (`bookings`) hoặc hóa đơn (`invoices`), **tuyệt đối cấm xóa vĩnh viễn khỏi Database (`Hard Delete Restricted`)**.  
    - Thay vào đó, hệ thống chỉ thực hiện **Xóa mềm (`Soft Delete`)** bằng cách chuyển trạng thái sang `is_active = false` hoặc cập nhật timestamp `deleted_at = NOW()` để giữ nguyên tính toàn vẹn của lịch sử kế toán và đối soát.

---

## 8. WORKFLOW CỦA TỪNG ACTOR

Phần này trực quan hóa luồng thao tác chuẩn của 4 tác nhân chính trong hệ thống thông qua sơ đồ dòng chảy nghiệp vụ (`Mermaid Flowchart`).

### 8.1 Workflow Khách hàng (Customer Workflow)

```mermaid
flowchart TD
    Start([Khách hàng truy cập Web]) --> Auth{Đã đăng nhập?}
    Auth -- Chưa --> Register[Đăng ký / Đăng nhập tài khoản]
    Register --> Home[Trang chủ & Danh mục dịch vụ]
    Auth -- Rồi --> Home
    
    Home --> ChooseFlow{Khách hàng muốn làm gì?}
    
    ChooseFlow -- 1. Tư vấn kiểu tóc --> AI[Tải ảnh khuôn mặt lên AI Engine]
    AI --> AI_Result[Nhận kết quả khuôn mặt & 5 mẫu tóc gợi ý]
    AI_Result --> Fav[Lưu vào Yêu thích hoặc chọn Đặt lịch ngay]
    Fav --> BookingStep
    
    ChooseFlow -- 2. Đặt lịch trực tiếp --> BookingStep[Chọn Dịch vụ & Chọn Barber]
    BookingStep --> CheckSlot[Chọn Ngày & Khung giờ trống hợp lệ]
    CheckSlot --> LockSlot[Khóa Slot 10 phút & Tạo Booking tạm thời]
    LockSlot --> PayDeposit[Quét QR Banking thanh toán Tiền cọc]
    PayDeposit --> Confirmed([Lịch hẹn được xác nhận thành công])
    
    Confirmed --> AtShop[Khách đến tiệm check-in & Cắt tóc]
    AtShop --> PayFinal[Thanh toán hóa đơn cuối cùng tại quầy]
    PayFinal --> Review[Chấm điểm 1-5 sao & Đánh giá Barber]
    Review --> End([Hoàn tất chu trình])
```

### 8.2 Workflow Thợ cắt tóc (Barber Workflow)

```mermaid
flowchart TD
    Start([Barber đăng nhập trang làm việc]) --> Dashboard[Xem Dashboard ca làm việc hôm nay]
    Dashboard --> Action{Thao tác nghiệp vụ}
    
    Action -- 1. Kiểm tra lịch mới --> CheckNew[Xem danh sách Booking chờ xác nhận]
    CheckNew --> Decide{Lịch có phù hợp không?}
    Decide -- Hợp lệ --> Accept[Nhấn Xác nhận lịch hẹn Confirmed]
    Decide -- Kín lịch/Sự cố --> Reject[Nhấn Từ chối & Ghi rõ lý do]
    
    Action -- 2. Phục vụ khách --> InProg[Chuyển trạng thái sang In Progress]
    InProg --> DoService[Thực hiện cắt tóc & tạo kiểu cho khách]
    DoService --> Comp[Nhấn Hoàn thành Completed sau khi xong]
    
    Action -- 3. Quản lý lịch ca --> Sched[Đăng ký lịch làm tuần tới]
    Sched --> NeedLeave{Cần xin nghỉ phép?}
    NeedLeave -- Có --> Leave[Gửi yêu cầu Xin nghỉ/Đổi ca cho Admin]
    NeedLeave -- Không --> Busy[Bấm Nghỉ giải lao 30 phút nếu cần]
    
    Action -- 4. Quản lý Gallery --> UpImg[Tải hình ảnh mẫu tóc thực tế lên Gallery]
    UpImg --> End([Cập nhật hệ thống thành công])
```

### 8.3 Workflow Lễ tân (Receptionist Workflow)

```mermaid
flowchart TD
    Start([Lễ tân đăng nhập giao diện quầy]) --> Desk[Theo dõi lịch hẹn cửa hàng trong ngày]
    Desk --> ClientArrive{Khách đến tiệm là ai?}
    
    ClientArrive -- Khách đã đặt lịch trước --> Search[Tìm theo SĐT / Mã Booking]
    Search --> CheckIn[Bấm Check-in / Đang phục vụ cho khách]
    
    ClientArrive -- Khách vãng lai Walk-in --> WalkIn[Tạo nhanh Booking tại quầy]
    WalkIn --> Assign[Tìm & Gán Barber đang rảnh slot]
    Assign --> CheckIn
    
    CheckIn --> Serve[Thợ thực hiện dịch vụ cho khách]
    Serve --> AddMore{Khách có chọn thêm dịch vụ phụ?}
    AddMore -- Có --> AddSvc[Bổ sung dịch vụ vào đơn hiện tại]
    AddMore -- Không --> WaitComp[Chờ thợ hoàn thành dịch vụ]
    AddSvc --> WaitComp
    
    WaitComp --> POS[Mở màn hình POS Thanh toán]
    POS --> Deduct[Tự động trừ tiền cọc & Nhập mã Voucher]
    Deduct --> Collect[Thu tiền còn lại Tiền mặt / Quét QR]
    Collect --> Print[In hóa đơn POS & Xác nhận Hoàn thành]
    Print --> End([Hoàn tất phục vụ khách])
```

### 8.4 Workflow Quản trị viên (Admin / Manager Workflow)

```mermaid
flowchart TD
    Start([Admin đăng nhập Portal quản trị]) --> Dash[Xem Dashboard thống kê & Doanh thu]
    Dash --> Module{Quản lý Module nào?}
    
    Module -- 1. Nhân sự & Khách hàng --> Users[CRUD Tài khoản, phân quyền, gán chi nhánh]
    Module -- 2. Dịch vụ & Bảng giá --> Services[CRUD Dịch vụ, cấu hình thời gian & đặt cọc]
    Module -- 3. Gallery & AI Data --> AIData[Quản lý mẫu tóc chuẩn & Mapping khuôn mặt AI]
    Module -- 4. Phê duyệt ca làm --> LeaveAppr[Duyệt yêu cầu Đăng ký ca / Xin nghỉ của Barber]
    Module -- 5. Kiểm duyệt Review --> ReviewMod[Đọc phản hồi khách hàng, ẩn/xóa đánh giá spam]
    Module -- 6. Đối soát tài chính --> Audit[Kiểm tra hóa đơn, thanh toán & Xuất báo cáo Excel]
    
    Users --> End([Đảm bảo hệ thống vận hành trơn tru])
    Services --> End
    AIData --> End
    LeaveAppr --> End
    ReviewMod --> End
    Audit --> End
```

---

## 9. LUỒNG DỮ LIỆU (DATA FLOW)

Kiến trúc dữ liệu của **Vintage Fade Barber Shop** được thiết kế chuỗi liên kết chặt chẽ theo chuẩn **Relational Database Schema (PostgreSQL / MySQL)**. Dưới đây là sơ đồ dòng chảy dữ liệu (`Entity Relationship Data Flow`) thể hiện cách thức các bản ghi được sinh ra, chuyển hóa và kế thừa qua từng giai đoạn nghiệp vụ:

```mermaid
flowchart LR
    subgraph L1["Tầng Người Dùng & Nhân Sự"]
        U["users<br>Khách hàng / Admin"]
        E["employees<br>Nhân viên / Lễ tân"]
        B["barbers<br>Thợ cắt tóc chuyên môn"]
        U --- E
        E --- B
    end

    subgraph L2["Tầng Danh Mục & Cấu Hình"]
        SC["service_categories<br>Nhóm dịch vụ"]
        S["services<br>Dịch vụ chi tiết"]
        BSch["barber_schedules<br>Lịch làm việc thợ"]
        SC ---> S
        B ---> BSch
    end

    subgraph L3["Tầng Đặt Lịch & Phục Vụ"]
        BK["bookings<br>Lịch hẹn trung tâm"]
        BS["booking_services<br>Chi tiết dịch vụ"]
        BL["booking_status_logs<br>Lịch sử đổi trạng thái"]
        U ---> BK
        B ---> BK
        BK ---> BS
        S ---> BS
        BK ---> BL
    end

    subgraph L4["Tầng Tài Chính & Hóa Đơn"]
        P["payments<br>Thanh toán & Đặt cọc"]
        INV["invoices<br>Hóa đơn tổng kết"]
        ID["invoice_details<br>Dòng chi tiết hóa đơn"]
        V["vouchers<br>Mã giảm giá"]
        BK ---> P
        BK ---> INV
        INV ---> ID
        BS ---> ID
        V ---> INV
    end

    subgraph L5["Tầng Đánh Giá & AI Engine"]
        REV["reviews<br>Đánh giá chung"]
        SREV["service_reviews<br>Đánh giá từng dịch vụ"]
        FA["face_analyses<br>Kết quả phân tích AI"]
        HS["hairstyles<br>Kho mẫu tóc"]
        HSI["hairstyle_images<br>Hình ảnh mẫu tóc"]
        BK ---> REV
        REV ---> SREV
        U ---> FA
        FA -. Mapping .-> HS
        HS ---> HSI
    end
```

### 9.1 Diễn giải dòng chảy dữ liệu qua các Entity chính
1. **Giai đoạn Khởi tạo (Master Data Initiation)**:
   - Khi Admin thêm thợ cắt tóc mới, bản ghi tạo ra tại `users` (thông tin đăng nhập) -> liên kết `1:1` với `employees` (mã nhân viên, lương, chi nhánh) -> liên kết `1:1` với `barbers` (cấp bậc tay nghề, số năm kinh nghiệm, điểm số trung bình).
   - Danh mục và bảng giá được tạo tại `service_categories` -> `services` (giá, thời gian thực hiện, tiền cọc).
2. **Giai đoạn Đặt lịch (Booking Creation)**:
   - Khách hàng bấm đặt lịch tạo ra bản ghi trung tâm `bookings` (chứa `user_id`, `barber_id`, `start_time`, `end_time`).
   - Các dịch vụ được chọn bóc tách thành nhiều bản ghi `booking_services` (`booking_id`, `service_id`, `price`).
   - Mọi thay đổi trạng thái từ lúc đặt (`Pending`) -> xác nhận (`Confirmed`) -> cắt tóc (`In Progress`) đều sinh ra bản ghi nhật ký tại `booking_status_logs` để dễ dàng truy vết khi có tranh chấp.
3. **Giai đoạn Thanh toán cọc & Hóa đơn (Financial Processing)**:
   - Khi khách trả cọc qua QR, bản ghi sinh ra tại `payments` (`booking_id`, `amount`, `payment_type = 'Deposit'`, `status = 'Success'`).
   - Khi hoàn thành cắt tóc, Lễ tân mở POS. Hệ thống tự động khởi tạo `invoices` (`booking_id`, `total_amount`, `discount_amount`, `final_amount`) và sao chép các dịch vụ đã hoàn thành từ `booking_services` sang `invoice_details`. Khấu trừ tiền từ `payments` và áp dụng `vouchers`.
4. **Giai đoạn Hậu dịch vụ (Post-Service & AI Loop)**:
   - Buổi cắt hoàn tất (`Completed & Paid`), khách hàng tạo bản ghi `reviews` (`booking_id`, `rating`, `comment`). Trigger Database tự động tính toán trung bình cộng (`AVG(rating)`) để cập nhật ngược vào trường `average_rating` của bảng `barbers`.
   - Dữ liệu `face_analyses` của khách hàng và các mẫu tóc đã chọn (`hairstyles`) được lưu lại làm dữ liệu lịch sử để hệ thống AI Recommendation tiếp tục học hỏi và cá nhân hóa sâu hơn cho các lần truy cập kế tiếp.

---

## 10. CÁC MODULE CỦA HỆ THỐNG

Để đảm bảo tính linh hoạt, dễ bảo trì và khả năng mở rộng trong tương lai (`High Maintainability & Scalability`), hệ thống được phân chia thành **10 Module nghiệp vụ độc lập theo kiến trúc Modular Monolith (hoặc Microservices-ready)**:

```mermaid
block-beta
    columns 4
    Auth["1. Authentication & Authorization Module"]:1
    User["2. User & Employee Management Module"]:1
    Barber["3. Barber & Schedule Module"]:1
    Service["4. Service & Category Module"]:1
    
    Booking["5. Booking & Slot Engine Module"]:1
    POS["6. Payment & Invoice POS Module"]:1
    Review["7. Review & Rating Module"]:1
    AI["8. AI Recommendation & Gallery Module"]:1
    
    Notif["9. Notification Engine Module"]:2
    Dash["10. Dashboard & Analytics Module"]:2
```

### 10.1 Trách nhiệm kỹ thuật chi tiết của từng Module

1. **Authentication & Authorization Module (`auth.module`)**
   - *Trách nhiệm*: Quản lý vòng đời xác thực người dùng. Xử lý Đăng ký, Đăng nhập, Đổi mật khẩu, Quên mật khẩu qua Token.
   - *Công nghệ & Kỹ thuật*: Sử dụng `JSON Web Token (JWT)` với cơ chế `Access Token` (thời gian sống ngắn 15 phút) và `Refresh Token` (lưu trữ an toàn trong `HTTPOnly Cookie`). Tích hợp `Bcrypt` mã hóa mật khẩu **10 rounds** salt. Cung cấp Middleware `verifyRole` để chặn các request sai thẩm quyền.

2. **User & Employee Management Module (`user.module` & `employee.module`)**
   - *Trách nhiệm*: Quản lý hồ sơ người dùng (Customer Profile) và hồ sơ nhân sự nội bộ (Employees, Receptionists).
   - *Công nghệ & Kỹ thuật*: Cung cấp API CRUD. Hỗ trợ tìm kiếm, lọc, phân trang (`Pagination`). Xử lý cập nhật ảnh đại diện lên Cloud.

3. **Barber & Schedule Management Module (`barber.module`)**
   - *Trách nhiệm*: Quản lý thông tin chuyên môn của thợ cắt tóc, ca làm việc hàng tuần, đăng ký nghỉ phép và cấu hình lịch trình.
   - *Công nghệ & Kỹ thuật*: Xử lý logic chia ca làm việc (`Shift Generation`). Kiểm tra xung đột khi đổi ca (`Shift Swap Validation`). Tự động mở/đóng các khung giờ làm việc theo cấu hình ngày nghỉ lễ.

4. **Service & Category Module (`service.module`)**
   - *Trách nhiệm*: Quản lý danh mục nhóm dịch vụ (`service_categories`) và chi tiết bảng giá các dịch vụ cắt tóc (`services`).
   - *Công nghệ & Kỹ thuật*: Quản lý cấu hình giá, thời gian thực hiện chuẩn (Ví dụ: 30 phút, 45 phút), định mức tiền đặt cọc tối thiểu và trạng thái ẩn/hiện (`Active/Inactive`).

5. **Booking & Slot Engine Module (`booking.module`) - *Core Module***
   - *Trách nhiệm*: Là trái tim của hệ thống. Xử lý toàn bộ logic đặt lịch, tính toán khung giờ trống (`Available Slots Calculation`), khóa slot tạm thời và quản lý vòng đời trạng thái lịch hẹn.
   - *Công nghệ & Kỹ thuật*: Sử dụng thuật toán phân chia khe thời gian động (`Dynamic Interval Partitioning`). Tích hợp **Database Transaction & Row Locking (`SELECT FOR UPDATE`)** để chống lỗi Double Booking. Ghi nhật ký mọi thao tác vào `booking_status_logs`.

6. **Payment & Invoice POS Module (`payment.module` & `invoice.module`)**
   - *Trách nhiệm*: Quản lý giao dịch thanh toán đặt cọc online, tính toán hóa đơn POS tại quầy, khấu trừ cọc, áp dụng mã giảm giá và in biên lai.
   - *Công nghệ & Kỹ thuật*: Tích hợp cổng thanh toán VietQR / VNPay / MoMo với cơ chế lắng nghe Webhook (`Payment Notification Webhook`) có chữ ký bảo mật (`HMAC-SHA256 verification`). Cung cấp cơ chế khóa lạc quan (`Optimistic Locking`) khi Lễ tân xác nhận thanh toán hóa đơn.

7. **Review & Rating Module (`review.module`)**
   - *Trách nhiệm*: Tiếp nhận và hiển thị đánh giá số sao, bình luận từ khách hàng sau khi trải nghiệm xong dịch vụ. Cung cấp công cụ kiểm duyệt cho Admin.
   - *Công nghệ & Kỹ thuật*: Trigger tự động tính toán lại điểm rating trung bình (`average_rating`) khi có bài review mới hoặc khi Admin xóa bài review vi phạm. Chặn đánh giá trùng lặp bằng chỉ mục `UNIQUE(booking_id)`.

8. **AI Recommendation & Gallery Module (`ai.module` & `gallery.module`)**
   - *Trách nhiệm*: Quản lý kho mẫu tóc chuẩn (`hairstyles`, `hairstyle_images`), tiếp nhận ảnh khuôn mặt khách hàng để gửi sang AI Engine phân tích và trả về gợi ý.
   - *Công nghệ & Kỹ thuật*: Giao tiếp HTTP/REST hoặc gRPC với Python AI Microservice. Xử lý upload ảnh `multipart/form-data`. Phân loại tag khuôn mặt (`Round`, `Oval`, `Square`...).

9. **Notification Engine Module (`notification.module`)**
   - *Trách nhiệm*: Gửi thông báo tự động cho Khách hàng, Barber, Lễ tân và Admin khi có các sự kiện quan trọng phát sinh (Có lịch hẹn mới, hủy lịch, thanh toán xong, nhắc lịch trước 1 giờ).
   - *Công nghệ & Kỹ thuật*: Hỗ trợ gửi thông báo nội bộ trên Website (`In-app Notification`) lưu trong bảng `notifications`. Hỗ trợ mở rộng tích hợp Socket.IO (`Real-time WebSocket Push`) và gửi Email qua Nodemailer / SendGrid.

10. **Dashboard & Business Analytics Module (`analytics.module`)**
    - *Trách nhiệm*: Tổng hợp dữ liệu kinh doanh, vẽ biểu đồ doanh thu theo thời gian, tính toán hiệu suất làm việc của thợ và các dịch vụ bán chạy nhất.
    - *Công nghệ & Kỹ thuật*: Sử dụng các câu lệnh truy vấn tổng hợp phức tạp (`SQL aggregation: SUM, COUNT, GROUP BY DATE_TRUNC`). Tích hợp cơ chế bộ nhớ đệm (`Redis Caching`) cho các chỉ số Dashboard để tránh làm chậm hệ thống khi dữ liệu lên tới hàng chục nghìn bản ghi. Hỗ trợ xuất dữ liệu ra file `Excel (.xlsx)` qua `SheetJS/ExcelJS` và `PDF` qua `Puppeteer/PDFKit`.

---

## 11. MỐI QUAN HỆ VÀ PHỤ THUỘC GIỮA CÁC MODULE

Để tránh tình trạng phụ thuộc vòng (`Circular Dependency`) gây khó khăn khi viết Unit Test hoặc tách Microservices sau này, các Module trong hệ thống được thiết kế tuân thủ nguyên tắc **Kiến trúc Phân tầng (Layered Module Dependency Map)**:

```mermaid
graph TD
    subgraph M1["Core Foundation Layer"]
        Auth["1. Authentication & Authorization"]
        User["2. User & Employee Management"]
    end

    subgraph M2["Catalog & Schedule Layer"]
        Service["4. Service & Category Module"]
        Barber["3. Barber & Schedule Module"]
        AI["8. AI & Gallery Module"]
    end

    subgraph M3["Business Execution Layer"]
        Booking["5. Booking & Slot Engine Module"]
    end

    subgraph M4["Transaction & Settlement Layer"]
        POS["6. Payment & Invoice Module"]
        Review["7. Review & Rating Module"]
    end

    subgraph M5["Support & Analytics Layer"]
        Notif["9. Notification Module"]
        Dash["10. Dashboard & Analytics Module"]
    end

    Booking -->|"Phụ thuộc vào"| Auth
    Booking -->|"Phụ thuộc vào"| User
    Booking -->|"Phụ thuộc vào"| Service
    Booking -->|"Phụ thuộc vào"| Barber
    
    AI -->|"Truy xuất từ"| Service
    AI -->|"Truy xuất từ"| Barber

    POS -->|"Phụ thuộc vào"| Booking
    POS -->|"Phụ thuộc vào"| Service
    
    Review -->|"Phụ thuộc vào"| Booking
    Review -->|"Phụ thuộc vào"| Barber

    Notif -->|"Lắng nghe sự kiện từ"| Booking
    Notif -->|"Lắng nghe sự kiện từ"| POS

    Dash -->|"Tổng hợp dữ liệu từ"| POS
    Dash -->|"Tổng hợp dữ liệu từ"| Booking
    Dash -->|"Tổng hợp dữ liệu từ"| Review
```

### 11.1 Phân tích chi tiết các sự phụ thuộc cốt lõi:
- **`Booking Module` (Trái tim hệ thống)**: Phụ thuộc trực tiếp vào `User Module` (để lấy thông tin khách và thợ), `Service Module` (để tính thời lượng và giá tiền) và `Barber Schedule Module` (để kiểm tra ca làm việc rảnh). Bất kỳ thay đổi nào từ bảng giá dịch vụ hay ca nghỉ của thợ đều tác động ngay đến khả năng đặt lịch của `Booking Module`.
- **`Payment & Invoice POS Module`**: Phụ thuộc hoàn toàn vào kết quả của `Booking Module` (để trừ tiền đặt cọc) và `Service Module` (để tính tiền các dịch vụ đã hoàn thành trong `booking_services`).
- **`Review Module`**: Chỉ có thể được kích hoạt dựa trên trạng thái `Completed & Paid` của `Booking Module` và `POS Module`.
- **`Dashboard & Analytics Module`**: Là module nằm ở tầng trên cùng (Top-level aggregation), phụ thuộc dữ liệu Chỉ đọc (`Read-Only`) từ tất cả các module bên dưới (đặc biệt là `invoices`, `bookings` và `reviews`).

---

## 12. ĐỊNH HƯỚNG PHÁT TRIỂN (MVP vs FUTURE ENHANCEMENT)

Phân định rõ ràng giữa phạm vi sản phẩm khả thi tối thiểu (**MVP - Minimum Viable Product**) bắt buộc phải hoàn thành cho giai đoạn bảo vệ Đồ án tốt nghiệp và các tính năng nâng cao (**Future Enhancement**) để mở rộng hệ thống khi triển khai thương mại thực tế.

| Phân hệ / Module | Giai đoạn MVP (Bắt buộc hoàn thành trong Đồ án) | Giai đoạn Future Enhancement (Mở rộng thương mại) |
| :--- | :--- | :--- |
| **1. Đăng ký & Xác thực** | - Đăng ký, đăng nhập cơ bản bằng Email/Password.<br>- Xác thực JWT Access Token & Refresh Token.<br>- Phân quyền 4 Actor chuẩn (`Customer`, `Barber`, `Receptionist`, `Admin`). | - Đăng nhập nhanh qua Mạng xã hội (`Google OAuth 2.0 / Facebook`).<br>- Xác thực 2 bước 2FA hoặc gửi mã OTP qua SMS/Zalo ZNS.<br>- Chức năng "Quên mật khẩu" tự động gửi link reset qua Email. |
| **2. AI Recommendation** | - Upload ảnh tĩnh (`.jpg/.png`), kiểm tra định dạng/kích thước.<br>- Phân tích khuôn mặt 2D trả về 1 trong 5-6 nhóm khuôn mặt chuẩn.<br>- Mapping và gợi ý danh sách mẫu tóc phù hợp từ `hairstyles`. | - AI 3D Face Mapping & Simulation (Cho phép ghép thử kiểu tóc trực tiếp lên khuôn mặt khách hàng bằng công nghệ Augmented Reality - AR).<br>- AI tự động nhận diện chất tóc (tóc mỏng, tóc xoăn, tóc dày) để tư vấn sản phẩm sáp/gel gội phù hợp. |
| **3. Đặt lịch & Quản lý Slot** | - Đặt lịch chọn thợ, chọn dịch vụ, chọn slot giờ rảnh.<br>- Khóa slot tạm thời và kiểm tra chống trùng lịch (`Concurrency Check`).<br>- Hủy lịch trực tuyến (Trước 2 giờ hoàn cọc, sau 2 giờ mất cọc). | - Đặt lịch lặp lại định kỳ (`Recurring Bookings` - Ví dụ: Tự đặt lịch cắt tóc 2 tuần/lần vào Sáng Chủ Nhật).<br>- Danh sách chờ (`Waiting List`): Nếu thợ hot đã kín lịch, khách có thể đăng ký chờ, khi có người hủy slot, hệ thống tự báo cho người trong Waiting List. |
| **4. Thanh toán & POS** | - Tích hợp cổng thanh toán QR Banking (VietQR động) thu tiền cọc.<br>- Giao diện POS Lễ tân thu tiền mặt/QR, trừ cọc, áp Voucher cơ bản.<br>- Cập nhật trạng thái `Paid` và In hóa đơn tại quầy. | - Tích hợp đa cổng thanh toán quốc tế và trong nước: VNPay, MoMo, ZaloPay, Apple Pay, Thẻ tín dụng Visa/Mastercard.<br>- Tự động xuất Hóa đơn điện tử hợp lệ (E-Invoice) gửi thẳng cơ quan thuế. |
| **5. Khuyến mãi & Loyalty** | - Quản lý mã giảm giá Voucher (`vouchers`) theo số tiền hoặc `%`.<br>- Kiểm tra hạn sử dụng và điều kiện đơn hàng tối thiểu. | - Hệ thống tích điểm thành viên (`Loyalty Points & Tier System`): Cắt mỗi 100k tích 10 điểm, thăng hạng Bronze/Silver/Gold/Diamond để hưởng ưu đãi đặc quyền.<br>- Gói thành viên VIP cắt tóc không giới hạn trong tháng (`Monthly Haircut Subscription`). |
| **6. Thông báo & Báo cáo** | - Gửi thông báo trong ứng dụng (`In-app notifications`).<br>- Dashboard biểu đồ doanh thu và số lượng đơn hàng cơ bản.<br>- Xuất báo cáo Excel đơn giản. | - Thông báo theo thời gian thực với `WebSocket / Socket.IO` (Nhảy thông báo ngay không cần tải lại trang).<br>- Push Notification qua Mobile App / Zalo ZNS.<br>- Báo cáo phân tích chuyên sâu bằng AI Business Intelligence (Dự báo doanh thu tháng tới, cảnh báo thợ có tỷ lệ hủy lịch cao). |

---

## 13. DANH SÁCH USE CASE TỔNG HỢP

Dưới đây là bảng tổng hợp danh sách **Toàn bộ 35 Use Case cốt lõi** của hệ thống **Vintage Fade Barber Shop** được đánh mã chuẩn hóa để phục vụ cho công tác kiểm thử (QA Testing) và theo dõi tiến độ phát triển:

| STT | Mã Use Case | Tên Use Case nghiệp vụ | Actor chính | Mô tả vắn tắt |
| :---: | :--- | :--- | :--- | :--- |
| **1** | `UC_KH_01` | Đăng ký tài khoản khách hàng | Khách hàng | Tạo tài khoản mới với Email, SĐT, Họ tên, Mật khẩu. |
| **2** | `UC_KH_02` | Đăng nhập hệ thống | Khách hàng | Xác thực Email/Password, lấy Token và vào giao diện Khách. |
| **3** | `UC_KH_03` | Quản lý hồ sơ cá nhân | Khách hàng | Xem, sửa họ tên, SĐT, cập nhật ảnh đại diện cá nhân. |
| **4** | `UC_KH_04` | Xem danh sách & thông tin Barber | Khách hàng | Duyệt danh sách thợ cắt tóc, xem hình ảnh, rating và thế mạnh. |
| **5** | `UC_KH_05` | Xem danh mục & bảng giá dịch vụ | Khách hàng | Duyệt các dịch vụ cắt, uốn, nhuộm, giá tiền và thời gian làm. |
| **6** | `UC_KH_06` | Upload ảnh khuôn mặt | Khách hàng | Tải ảnh chân dung lên hệ thống để chuẩn bị phân tích AI. |
| **7** | `UC_KH_07` | AI Gợi ý kiểu tóc | Khách hàng | AI nhận diện khuôn mặt và mapping hiển thị 5 mẫu tóc hợp nhất. |
| **8** | `UC_KH_08` | Lưu kiểu tóc yêu thích | Khách hàng | Thêm các mẫu tóc AI hoặc Gallery vào bộ sưu tập Yêu thích. |
| **9** | `UC_KH_09` | Đặt lịch cắt tóc trực tuyến | Khách hàng | Chọn thợ, dịch vụ, ngày giờ rảnh và khóa slot tạm thời. |
| **10** | `UC_KH_10` | Thanh toán đặt cọc online | Khách hàng | Quét mã VietQR chuyển khoản tiền cọc để xác nhận lịch hẹn. |
| **11** | `UC_KH_11` | Hủy lịch hẹn & Hoàn cọc | Khách hàng | Tự hủy lịch trước thời gian quy định, giải phóng slot và nhận hoàn cọc. |
| **12** | `UC_KH_12` | Xem lịch sử đặt lịch | Khách hàng | Kiểm tra danh sách các lịch hẹn đã đặt theo từng trạng thái. |
| **13** | `UC_KH_13` | Đánh giá Barber & Dịch vụ | Khách hàng | Chấm điểm 1-5 sao và viết bình luận cho thợ sau khi cắt xong. |
| **14** | `UC_KH_14` | Xem thông báo cá nhân | Khách hàng | Xem các thông báo về trạng thái booking, nhắc lịch, khuyến mãi. |
| **15** | `UC_BB_01` | Xác nhận / Từ chối lịch hẹn | Thợ cắt tóc | Xem lịch mới được gán, nhấn xác nhận hoặc từ chối nếu có sự cố. |
| **16** | `UC_BB_02` | Cập nhật trạng thái dịch vụ | Thợ cắt tóc | Chuyển trạng thái booking từ `Confirmed` -> `In Progress` -> `Completed`. |
| **17** | `UC_BB_03` | Quản lý gallery kiểu tóc cá nhân | Thợ cắt tóc | Thêm, sửa, xóa các hình ảnh mẫu tóc thực tế do chính thợ cắt. |
| **18** | `UC_BB_04` | Quản lý hồ sơ Barber | Thợ cắt tóc | Cập nhật tiểu sử, kinh nghiệm và thế mạnh kỹ thuật cá nhân. |
| **19** | `UC_BB_05` | Xem đánh giá từ khách hàng | Thợ cắt tóc | Xem điểm rating trung bình và đọc nhận xét của khách (Read-only). |
| **20** | `UC_BB_06` | Quản lý lịch làm việc cá nhân | Thợ cắt tóc | Xem lịch tuần, đăng ký ca làm, xin nghỉ/đổi ca, bấm bận đột xuất. |
| **21** | `UC_LT_01` | Quản lý lịch hẹn tại quầy | Lễ tân | Xem danh sách booking toàn cửa hàng, tìm khách, hỗ trợ Check-in. |
| **22** | `UC_LT_02` | Tạo lịch hẹn nhanh (Walk-in) | Lễ tân | Tạo booking trực tiếp cho khách đến tiệm không đặt trước. |
| **23** | `UC_LT_03` | Quản lý trạng thái dịch vụ | Lễ tân | Theo dõi tiến độ từng ghế cắt, điều chuyển thợ khi cần thiết. |
| **24** | `UC_LT_04` | Bổ sung dịch vụ phát sinh | Lễ tân | Thêm dịch vụ phụ vào lịch hẹn của khách đang thực hiện cắt tóc. |
| **25** | `UC_LT_05` | Thanh toán hóa đơn & In POS | Lễ tân | Tính tổng tiền, trừ cọc, áp voucher, thu tiền mặt/QR và in biên lai. |
| **26** | `UC_AD_01` | Quản lý lịch hẹn toàn diện | Quản trị viên | Theo dõi toàn bộ booking, lọc, can thiệp xử lý hủy hoặc đổi thợ. |
| **27** | `UC_AD_02` | Quản lý tài khoản người dùng | Quản trị viên | CRUD, tìm kiếm, phân quyền, khóa/mở khóa tài khoản `users`. |
| **28** | `UC_AD_03` | Quản lý nhân viên & Barber | Quản trị viên | CRUD hồ sơ thợ cắt tóc, thiết lập lương, cấp bậc, gán chi nhánh. |
| **29** | `UC_AD_04` | Quản lý dịch vụ & Danh mục | Quản trị viên | CRUD danh mục và dịch vụ cắt tóc, cấu hình giá bán và tiền cọc. |
| **30** | `UC_AD_05` | Quản lý Hairstyle Gallery | Quản trị viên | Quản lý kho mẫu tóc chuẩn toàn hệ thống, gắn nhãn khuôn mặt. |
| **31** | `UC_AD_06` | Quản lý AI Recommendation Data | Quản trị viên | Cập nhật quy tắc mapping khuôn mặt - kiểu tóc cho AI Engine. |
| **32** | `UC_AD_07` | Dashboard thống kê kinh doanh | Quản trị viên | Xem biểu đồ doanh thu, số đơn, top thợ xuất sắc, top dịch vụ hot. |
| **33** | `UC_AD_08` | Quản lý doanh thu & Giao dịch | Quản trị viên | Đối soát chi tiết hóa đơn, giao dịch cọc và xuất báo cáo Excel/PDF. |
| **34** | `UC_AD_09` | Quản lý & Kiểm duyệt Review | Quản trị viên | Kiểm tra đánh giá của khách, phản hồi hoặc ẩn/xóa bình luận spam. |
| **35** | `UC_AD_10` | Quản lý Mã giảm giá (Vouchers) | Quản trị viên | Tạo mới, cấu hình điều kiện, số tiền giảm, thời hạn mã khuyến mãi. |

---

## 14. KẾT LUẬN

Hệ thống đặt lịch cắt tóc trực tuyến và quản lý vận hành Barber Shop thông minh tích hợp trí tuệ nhân tạo (**Vintage Fade Barber Shop System**) là một đồ án có **tính thực tiễn cực kỳ cao**, giải quyết triệt để các nỗi đau nghiệp vụ (`Pain Points`) của cả 4 đối tượng trong hệ sinh thái ngành dịch vụ làm đẹp: Khách hàng – Thợ cắt tóc – Lễ tân – Quản trị viên.

### 14.1 Giá trị mang lại của dự án
1. **Về mặt vận hành thương mại**: Giúp cửa hàng chuyển đổi số 100% quy trình làm việc. Loại bỏ sai sót trong quản lý lịch hẹn, chấm dứt tình trạng thợ cắt tóc ngồi chờ bị động hoặc khách hàng xếp hàng dài gây bức xúc. Tránh thất thoát tài chính nhờ hệ thống POS và Dashboard minh bạch.
2. **Về mặt công nghệ & đột phá**: Sự kết hợp hoàn hảo giữa kiến trúc Web hiện đại (`React/TypeScript + Node.js/Express + TanStack Query`), cơ chế kiểm soát xử lý đồng thời (`Database Transaction & Row-locking`) và điểm nhấn sáng tạo **AI Recommendation (Computer Vision)** giúp tạo nên lợi thế cạnh tranh vượt trội so với các tiệm cắt tóc truyền thống trên thị trường.
3. **Về khả năng ứng dụng thực tế**: Cấu trúc cơ sở dữ liệu (`20 bảng chuẩn hóa 3NF`) cùng danh sách các Use Case, Business Rules được phân tích nghiêm ngặt trong tài liệu này đảm bảo hệ thống có thể được triển khai ngay tại các chuỗi Barber Shop thực tế có từ hàng chục đến hàng trăm chi nhánh mà vẫn duy trì tính ổn định, an toàn dữ liệu và hiệu năng cao.

### 14.2 Lời khuyên dành cho Lập trình viên mới tham gia dự án (New Developer Onboarding Guide)
- **Đối với Backend Developer**: Hãy đọc kỹ **Mục 5 (Phân tích chi tiết chức năng)** và **Mục 7 (Business Rules)** trước khi code. Đặc biệt chú ý đến luồng xử lý Transaction tại API Đặt lịch (`POST /api/bookings`) và logic tính tiền trừ cọc tại API Thanh toán (`POST /api/invoices/{id}/checkout`). Luôn tuân thủ nguyên tắc `Soft Delete` khi làm việc với ORM Sequelize.
- **Đối với Frontend Developer**: Hãy đọc kỹ tài liệu [huong_dan_code.md](file:///d:/datn/vintage-fade-barber/docs/huong_dan_code.md). Mọi Custom Hook gọi API (`TanStack Query`) đều phải bao gói trọn vẹn logic `onSuccess`, `onError`, hiển thị thông báo (`App.useApp().message`) và chuyển hướng trang bên trong Hook (`useAuth.ts` pattern) để giữ cho các UI Component mạch lạc, ngắn gọn và sạch sẽ nhất có thể.

*Tài liệu này là "Kim chỉ nam" nghiệp vụ của toàn bộ dự án. Mọi thay đổi về sau liên quan đến luồng chức năng hay cơ sở dữ liệu đều bắt buộc phải được thông qua Team Lead và cập nhật đồng bộ vào file markdown này.*

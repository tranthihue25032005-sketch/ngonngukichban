# 📋 Tài liệu Đặc tả Nghiệp vụ & Kỹ thuật: Đặt lịch Cắt tóc (UC_003)

**Dự án:** Vintage Fade Barber  
**Mã chức năng:** UC_003 - Haircut Booking (Đặt lịch dịch vụ cắt tóc)  
**Mục tiêu tài liệu:** Cung cấp đặc tả hoàn chỉnh 100% về luồng nghiệp vụ, quy tắc kiểm tra (validation), trạng thái giao diện (FE State) và luồng xử lý máy chủ (BE Processing). Lập trình viên Frontend và Backend chỉ cần tuân thủ tài liệu này để triển khai mà không cần tự suy luận hay phỏng đoán thêm.

---

## 1. Mục đích chức năng (Function Purpose)

### 1.1. Mục đích
Chức năng **Đặt lịch Cắt tóc (Booking)** là "trái tim" của hệ thống Vintage Fade Barber. Chức năng này cho phép khách hàng chủ động chọn dịch vụ cắt tóc/chăm sóc grooming, chọn thợ cắt tóc (Barber) yêu thích, chọn khung giờ phù hợp và thực hiện đặt lịch (kèm đặt cọc nếu có yêu cầu) một cách minh bạch, tự động và tiện lợi mà không cần gọi điện hay đến trực tiếp cửa hàng.

### 1.2. Đối tượng sử dụng (Actors)
- **Khách hàng (Customer):** Người sử dụng chính, thao tác trên giao diện Web/App Client để đặt lịch cho bản thân hoặc người thân.
- **Thợ cắt tóc (Barber):** Xem lịch đặt của khách hàng được gán cho mình để chuẩn bị phục vụ.
- **Lễ tân / Quản lý (Receptionist / Admin):** Theo dõi lịch đặt toàn cửa hàng, hỗ trợ đặt lịch giúp khách hoặc điều phối khi có sự cố.

### 1.3. Điều kiện tiên quyết (Pre-conditions)
- Khách hàng đã có tài khoản trên hệ thống và đang ở trạng thái **Hoạt động (Active)**.
- Khách hàng đã đăng nhập vào hệ thống (có JWT Access Token hợp lệ).
- Cửa hàng có ít nhất một dịch vụ đang hoạt động và một Barber đang có lịch làm việc phù hợp trong thời gian tới.

---

## 2. Database liên quan (Database Schema & Roles)

Dưới đây là danh sách toàn bộ các bảng trong cơ sở dữ liệu tham gia trực tiếp hoặc gián tiếp vào quá trình xử lý Đặt lịch:

| Tên bảng | Vai trò & Ý nghĩa nghiệp vụ trong chức năng Booking |
| :--- | :--- |
| **`users`** | Lưu thông tin tài khoản của khách hàng (Tên, số điện thoại, email, trạng thái tài khoản). Khi đặt lịch, hệ thống dùng `user_id` để định danh ai là người đặt, đồng thời kiểm tra xem tài khoản có bị khóa hay không. |
| **`employees` / `barbers`** | Lưu thông tin của thợ cắt tóc (Hệ số kinh nghiệm, chuyên môn, trạng thái làm việc). Định danh thợ cắt tóc nào sẽ phục vụ ca đặt lịch đó (`barber_id`). |
| **`services`** | Lưu danh sách dịch vụ của salon (Tên dịch vụ, đơn giá `price`, thời lượng thực hiện `duration` tính bằng phút, trạng thái hoạt động). Dùng để tính tổng tiền và tổng thời gian của buổi cắt tóc. |
| **`booking_services`** | Bảng trung gian (Many-to-Many) giữa `bookings` và `services`. Một đơn booking có thể chọn nhiều dịch vụ (VD: Cắt tóc fade + Gội đầu dưỡng sinh + Cạo mặt). Lưu lại đơn giá tại thời điểm đặt để tránh việc giá dịch vụ thay đổi sau này làm lệch lịch sử. |
| **`bookings`** | Bảng trung tâm lưu trữ đơn đặt lịch. Chứa các trường cốt lõi: `booking_code` (mã tra cứu), `customer_id`, `barber_id`, `booking_date` (ngày cắt), `start_time` (giờ bắt đầu), `end_time` (giờ kết thúc dự kiến), `total_duration`, `total_price`, `deposit_amount` (tiền cọc), `status` (trạng thái đơn), `note` (ghi chú của khách), và `reference_image` (ảnh mẫu tóc khách muốn cắt). |
| **`barber_schedules`** | Lưu lịch ca làm việc định kỳ hoặc theo ngày của từng Barber (Giờ bắt đầu ca, giờ kết thúc ca, ngày nghỉ). Dùng để xác định Barber có làm việc vào ngày/giờ khách chọn hay không. |
| **`payments`** | Lưu lịch sử giao dịch thanh toán (Thanh toán tiền cọc lúc đặt lịch hoặc thanh toán phần còn lại sau khi hoàn thành dịch vụ). Chứa thông tin cổng thanh toán (VNPay, MoMo, Tiền mặt), mã giao dịch và trạng thái thanh toán. |
| **`notifications`** | Lưu trữ các thông báo gửi đến Khách hàng, Barber, Lễ tân sau khi trạng thái đơn booking thay đổi (Tạo mới thành công, hủy, nhắc lịch). |
| **`booking_status_logs`** | Bảng lưu vết (Audit Log) lịch sử thay đổi trạng thái của booking (VD: Ai là người chuyển từ `PENDING` sang `CONFIRMED` vào thời gian nào, lý do là gì). Giúp tra cứu khi có tranh chấp hoặc khiếu nại từ khách hàng. |

> [!NOTE]
> **Lý do thiết kế bảng `booking_services` lưu lại `price` và `duration`:**  
> Giá tiền và thời lượng của một dịch vụ trong bảng `services` có thể được Admin cập nhật trong tương lai. Việc lưu snapshot (sao chép giá trị) vào `booking_services` tại thời điểm khách bấm đặt lịch giúp đảm bảo tính toàn vẹn lịch sử tài chính và thời gian của đơn booking đó.

---

## 3. Luồng nghiệp vụ tổng quan (Business Flow)

Dưới đây là sơ đồ luồng nghiệp vụ tổng quan từ lúc khách hàng bắt đầu chọn dịch vụ cho đến khi hoàn tất đặt lịch:

```mermaid
flowchart TD
    Start([1. Khởi tạo đặt lịch]) --> SelectServices["2. Chọn Dịch vụ (từng nhóm 1 DV)"]
    SelectServices --> CalcDuration["Tính Thời gian Barber & Thời gian Spa"]
    CalcDuration --> SelectBarber["3. Chọn Barber (Cụ thể / Ngẫu nhiên)"]
    SelectBarber --> SelectDate["4. Chọn Ngày (Trong 14 ngày)"]
    SelectDate --> FetchSlots["Hệ thống gọi API lấy danh sách Slot trống"]
    FetchSlots --> DisplaySlots{"Có Slot trống không?"}
    
    DisplaySlots -- Không --> ReSelect["Khách hàng chọn lại Ngày/Barber"]
    ReSelect --> SelectDate
    
    DisplaySlots -- Có --> SelectSlot["5. Chọn Khung giờ <Start Time>"]
    SelectSlot --> InputExtra["6. Nhập Ghi chú & Tải ảnh"]
    InputExtra --> SelectVoucher["7. Chọn Voucher (Lưu mã, chưa trừ tiền)"]
    SelectVoucher --> CheckDeposit["8. Đặt cọc (Nếu > 200k)"]
    
    CheckDeposit -- Thanh toán cọc OK --> CreateBooking["9. Tạo Booking (PENDING_CONFIRMATION)"]
    CheckDeposit -- Cọc thất bại --> CancelBooking["Hủy tạo Booking"]
    
    CreateBooking --> ConfirmBooking["10. Xác nhận lịch (Lễ tân xử lý thủ công)"]
    ConfirmBooking -- Đồng ý --> Confirmed["CONFIRMED & Gửi Email/Notif"]
    ConfirmBooking -- Quá thời gian chờ --> AutoCancel["Auto-Cancel & Hoàn cọc"]
    
    Confirmed --> ManageBooking["11. Quản lý Đổi/Hủy lịch"]
    ManageBooking --> CheckIn["12. Check-in (Đúng giờ/Sớm/Trễ/No-show)"]
    CheckIn --> InProgress["13. Phát sinh dịch vụ (In-Progress)"]
    InProgress --> Checkout["14. Hoàn thành (Checkout, trừ Voucher, Hóa đơn)"]
```

### 3.1. Diễn giải 14 Giai đoạn Nghiệp vụ
1. **Khởi tạo đặt lịch:** Lấy thông tin khách hàng từ tài khoản (họ tên, SĐT, email). Khách có thể đổi thông tin liên hệ cho đơn này mà không ảnh hưởng tài khoản gốc.
2. **Chọn dịch vụ:** Có nhiều nhóm dịch vụ. Mỗi nhóm chỉ được chọn tối đa 1 dịch vụ. Tính tổng giá tạm tính và tổng thời gian. Phân biệt **Thời gian Barber** và **Thời gian Spa**.
3. **Chọn Barber:** Chọn thợ cụ thể hoặc **Ngẫu nhiên** (Hệ thống tự quét thợ rảnh).
4. **Chọn ngày:** Chỉ đặt trong 14 ngày tới.
5. **Chọn khung giờ:** Kiểm tra Barber còn hoạt động, không trùng lịch (chỉ tính theo Thời gian Barber bị chiếm).
6. **Nhập thông tin bổ sung:** Ghi chú, ảnh mẫu.
7. **Chọn Voucher:** Khách chọn voucher. Chỉ lưu ID vào booking, voucher chỉ áp dụng trừ tiền khi Checkout.
8. **Đặt cọc:** >200k bắt buộc cọc online. Thanh toán hỏng -> Hủy đơn.
9. **Tạo Booking:** Hệ thống tạo đơn. Trạng thái khởi tạo: **PENDING_CONFIRMATION (Chờ xác nhận)**.
10. **Xác nhận lịch:** Lễ tân kiểm tra và xác nhận thủ công. Nếu quá thời gian quy định không xử lý, hệ thống tự động cảnh báo và hủy đơn (Auto-Cancel), hoàn cọc.
11. **Quản lý lịch hẹn:** Lễ tân có thể Đổi thợ/ngày/giờ (chạy lại toàn bộ rule validate Slot), Hủy lịch. Hủy trước 24h hoàn cọc.
12. **Check-in:** Đến sớm, đúng giờ, đến muộn, No-show.
13. **Phát sinh dịch vụ:** Thêm/bớt dịch vụ khi In-Progress. Tính lại tiền/thời gian. Check đủ thời gian không.
14. **Hoàn thành (Checkout):** Áp dụng Voucher, trừ cọc, thanh toán phần còn lại, xuất hóa đơn, review.

---

## 4. Business Rules (Quy tắc nghiệp vụ - BR)

Mỗi quy tắc nghiệp vụ dưới đây là một "bức tường lửa" để bảo vệ vận hành của cửa hàng. Lập trình viên bắt buộc phải kiểm tra và tuân thủ tuyệt đối:

| Mã Rule | Tên Quy tắc | Mô tả chi tiết | Lý do tồn tại (Why?) |
| :--- | :--- | :--- | :--- |
| **BR001** | **Bắt buộc Đăng nhập** | Khách hàng phải đăng nhập (tài khoản trạng thái `ACTIVE`) mới được thực hiện tạo booking. Khách vãng lai chỉ được xem danh sách dịch vụ và thợ. | Đảm bảo định danh được người đặt, tránh spam đơn ảo gây nhiễu lịch của salon. |
| **BR002** | **Trạng thái Dịch vụ hợp lệ** | Tất cả các dịch vụ trong danh sách chọn phải đang có trạng thái `ACTIVE` và chưa bị xóa tại thời điểm submit. | Tránh trường hợp khách mở tab từ hôm trước, hôm sau dịch vụ đã bị admin ngừng cung cấp nhưng vẫn đặt được. |
| **BR003** | **Trạng thái Barber hợp lệ** | Barber được chọn phải đang làm việc (`ACTIVE`), không bị nghỉ phép hoặc đã nghỉ việc tại ngày được chọn. | Đảm bảo chắc chắn có thợ phục vụ khách khi đến salon. |
| **BR004** | **Không đặt lịch trong Quá khứ** | Ngày và giờ bắt đầu (`start_time`) của đơn đặt lịch phải lớn hơn thời gian hiện tại ít nhất **30 phút** (Min Advance Time). | Khách không thể đặt các khung giờ đã trôi qua; salon có ít nhất 30 phút để chuẩn bị đón khách mới. |
| **BR005** | **Giới hạn thời gian đặt trước tối đa** | Khách hàng chỉ được phép đặt lịch trước tối đa **14 ngày** (Max Advance Days) tính từ ngày hiện tại. | Tránh việc khách đặt giữ chỗ quá xa trong tương lai rồi quên lịch hoặc thay đổi kế hoạch làm ảnh hưởng lịch làm việc của salon. |
| **BR006** | **Chống trùng lặp lịch (No Overlap)** | Khung giờ của booking mới (`[start_time, end_time)`) **tuyệt đối không được giao cắt (overlap)** với bất kỳ booking nào đã tồn tại của Barber đó (có trạng thái `PENDING`, `CONFIRMED`, `IN_PROGRESS`). | Một Barber không thể phục vụ 2 khách hàng cùng một thời điểm. Đây là quy tắc tối quan trọng nhất của hệ thống. |
| **BR007** | **Giới hạn booking đồng thời của Khách** | Một khách hàng không được có quá **2 đơn booking** đang ở trạng thái `PENDING` hoặc `CONFIRMED` trong cùng một ngày. | Tránh tình trạng 1 tài khoản đặt giữ chỗ hàng loạt slot đẹp của salon rồi hủy hoặc không đến (No-show). |
| **BR008** | **Khớp khung ca làm việc của Barber** | Thời gian bắt đầu và thời gian kết thúc dự kiến (`end_time = start_time + total_duration`) phải nằm trọn vẹn trong ca làm việc (Shift) của Barber trong ngày đó. | Tránh việc dịch vụ kéo dài vượt quá giờ nghỉ làm hoặc giờ đóng cửa của cửa hàng. |
| **BR009** | **Quy định Đặt cọc (Deposit Policy)** | Nếu `total_price` >= **200.000 VNĐ** hoặc khách hàng có lịch sử `No-show` (bỏ cọc/không đến) >= 1 lần, hệ thống bắt buộc yêu cầu đặt cọc trước **30%** giá trị đơn. | Bảo vệ chi phí cơ hội cho Barber đối với các combo dịch vụ tốn nhiều thời gian hoặc đối với khách hàng có lịch sử tín nhiệm thấp. |
| **BR010** | **Quản lý Trạng thái Thanh toán (Payment Status)** | - **Đơn yêu cầu cọc:** Khởi tạo là `WAITING_DEPOSIT`. Khách có tối đa 10 phút để thanh toán cọc, thành công chuyển sang `DEPOSITED`. Nếu quá 10 phút chưa cọc, tự động hủy đơn.<br>- **Đơn không yêu cầu cọc:** Khởi tạo là `UNPAID`.<br>- **Hoàn thành dịch vụ:** Khách thanh toán phần còn lại -> `PAID`.<br>*(Lưu ý: Chỉ dùng các Enum tiếng Anh này lưu trong Database/API, giao diện Frontend sẽ tự map sang tiếng Việt khi hiển thị)* | Giúp quản lý rõ ràng luồng tiền của khách hàng tại mọi thời điểm, tránh chiếm dụng slot ảo. |
| **BR011** | **Phân tách Thời gian Barber & Spa** | Nếu có dịch vụ Chăm sóc/Thư giãn, thời gian Barber bị chiếm = Tổng thời gian - Thời gian Spa. Slot trống chỉ tính dựa trên thời gian Barber bị chiếm. | Tránh việc Barber bị giam lịch vô ích trong lúc khách đang đi gội đầu, tối ưu hóa năng suất thợ. |
| **BR012** | **Áp dụng Voucher khi Checkout** | Voucher được chọn lúc đặt lịch chỉ lưu ID lại để giữ chỗ. Số tiền thực tế chỉ được trừ vào hóa đơn khi Hoàn thành (Checkout). | Khách hàng có thể thay đổi dịch vụ lúc đến quán. Trừ voucher ở bước cuối đảm bảo tính chính xác của % giảm giá. |
| **BR013** | **Trạng thái Khởi tạo Đơn** | Mọi đơn đặt lịch vừa tạo thành công đều mang trạng thái `PENDING_CONFIRMATION` (Chờ xác nhận). | Đảm bảo Lễ tân có quyền rà soát lại lịch trước khi chốt chính thức, tránh rủi ro hệ thống hoặc spam. |
| **BR014** | **Cảnh báo và Auto-Cancel khi quá hạn xác nhận** | - **Đơn cách lúc bắt đầu > 2 giờ:** Sau 2h tạo đơn -> Báo động. Sau 3h -> Auto Cancel.<br>- **Đơn cách lúc bắt đầu < 2 giờ:** Sau 15 phút tạo đơn -> Báo động. Sau 30 phút -> Auto Cancel.<br>Nếu Auto Cancel, tự động hoàn cọc 100% (nếu có) và báo khách. | Bắt buộc Lễ tân phải phản hồi khách hàng nhanh chóng, đặc biệt với đơn gấp không để khách bị treo lịch chờ đợi. |
| **BR015** | **Chính sách Hủy & Hoàn Cọc** | Hủy trước ít nhất 1 ngày (24h) -> Hoàn 100% cọc. Hủy muộn hơn -> Xử lý mất cọc. Riêng trường hợp khách hủy muộn vì lý do bất khả kháng (khách cần chứng minh), lễ tân có thể linh động hoàn 100% tiền cọc cho khách. | Bảo vệ quyền lợi cho cả khách hàng và salon, đồng thời thể hiện tính linh hoạt và chăm sóc khách hàng tốt. |

---

## 5. Validation Rules (Quy tắc kiểm tra dữ liệu)

Để đảm bảo trải nghiệm người dùng mượt mà và an toàn hệ thống, việc kiểm tra dữ liệu được chia làm 2 lớp: **Frontend Validation** (phản hồi tức thì cho người dùng) và **Backend Validation** (lớp bảo vệ cuối cùng, chống gian lận và xung đột dữ liệu).

### 5.1. Bảng phân định trách nhiệm Validation

| Trường dữ liệu | Frontend Validation (UI/UX) | Backend Validation (Security/Integrity) |
| :--- | :--- | :--- |
| **`contact_info`** | - Default: Tự động lấy Name, Phone, Email từ account.<br>- Cho phép user sửa trên form đặt lịch. | - Dữ liệu sửa đổi chỉ lưu vào bảng `bookings`, **tuyệt đối không UPDATE đè lên bảng `users` gốc**. |
| **`service_ids`** | - Required: Ít nhất 1 dịch vụ.<br>- **Mỗi nhóm (Category) chỉ được chọn tối đa 1 dịch vụ.**<br>- Giao diện nên dùng Radio Button theo từng nhóm thay vì Checkbox. | - Kiểm tra mảng không rỗng, các ID phải hợp lệ.<br>- Group by Category, đếm số lượng <= 1.<br>- Lấy `price` và `duration` chuẩn từ DB (tách riêng Thời gian Barber và Thời gian Spa theo BR011). |
| **`barber_id`** | - Chọn 1 thợ đích danh hoặc chọn **Ngẫu nhiên** (truyền `null`). | - Nếu truyền `null`, Backend tự query tìm thợ `ACTIVE` còn lịch rảnh khớp với *Thời gian Barber bị chiếm* rồi gán ID vào.<br>- Kiểm tra ID tồn tại, `ACTIVE` và có ca làm việc. |
| **`voucher_id`** | - Optional: Chọn 1 mã giảm giá. | - Kiểm tra hợp lệ (còn hạn, đủ điều kiện) nhưng KHÔNG trừ tiền ngay. Chỉ lưu ID vào booking. |
| **`booking_date`** | - Required.<br>- Disable các ngày trong quá khứ trên Calendar Picker.<br>- Disable các ngày vượt quá 14 ngày trong tương lai. | - Parse ngày chuẩn định dạng `YYYY-MM-DD`.<br>- Kiểm tra ngày >= `today` và <= `today + 14 days`.<br>- Kiểm tra salon có đóng cửa ngày đó không (Lễ/Tết). |
| **`start_time`** | - Required.<br>- Chỉ cho phép chọn từ danh sách các slot trống do API trả về.<br>- Disable các slot đã qua giờ trong ngày hiện tại. | - Kiểm tra định dạng `HH:mm`.<br>- Kiểm tra `start_time` >= `now() + 30 phút` (nếu đặt ngày hôm nay).<br>- **Kiểm tra xung đột lịch (Conflict Check):** Đoạn `[start_time, end_time)` không được trùng với bất kỳ đơn nào khác trong DB. |
| **`note`** | - Optional.<br>- Giới hạn tối đa **250 ký tự**.<br>- Hiển thị bộ đếm ký tự `(0/250)` trên textarea. | - Sanitize (làm sạch) chuỗi input, loại bỏ thẻ HTML/Script (XSS Prevention).<br>- Cắt bỏ khoảng trắng thừa, kiểm tra độ dài <= 250 ký tự. |
| **`payment_method`** | - Required nếu đơn có yêu cầu đặt cọc.<br>- Mặc định là `VNPAY`. | - Kiểm tra giá trị hợp lệ.<br>- Nếu đơn buộc đặt cọc theo BR009 mà gửi `CASH` -> Từ chối báo lỗi. |

---

## 6. Backend Processing (Quy trình xử lý phía Máy chủ)

Khi một request `POST /api/v1/bookings` được gửi lên, Backend phải thực hiện tuần tự 11 bước xử lý nghiêm ngặt dưới đây. **Tuyệt đối không đảo lộn thứ tự**, đặc biệt là bước kiểm tra xung đột và transaction.

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant Controller as Booking Controller
    participant Validator as Request Validator
    participant Service as Booking Service
    participant DB as PostgreSQL Database
    participant Gateway as Payment Gateway

    Client->>Controller: POST /bookings (payload)
    Controller->>Validator: Bước 1-3: Verify JWT & Validate Request Schema
    Validator-->>Controller: Schema OK & User Authenticated
    
    Controller->>Service: createBooking(userId, payload)
    
    Service->>DB: Bước 4: Kiểm tra User (Active? Ban? No-show count?)
    DB-->>Service: User OK
    
    Service->>DB: Bước 5: (Nếu Random) Tìm Barber rảnh / (Nếu chọn) Check Barber Active
    DB-->>Service: Barber OK
    
    Service->>DB: Bước 6 & 7: Lấy Services, tách Thời gian Barber/Spa & Check ca làm việc
    DB-->>Service: Services OK
    
    Service->>Service: Bước 8: Tính total_duration, total_price, deposit, barber_end_time
    
    Note over Service,DB: Bước 9: BẮT ĐẦU TRANSACTION & KHÓA DÒNG (SELECT FOR UPDATE)
    Service->>DB: BEGIN TRANSACTION
    Service->>DB: SELECT * FROM bookings WHERE barber_id = X AND date = Y FOR UPDATE
    DB-->>Service: Trả về danh sách bookings hiện tại (Đã khóa dòng)
    
    Service->>Service: Bước 10: Check Overlap (Dùng Barber Occupied Time)
    
    alt Có xung đột lịch (Trùng slot)
        Service->>DB: ROLLBACK TRANSACTION
        Service-->>Controller: Throw Error 409: Slot đã bị đặt
        Controller-->>Client: 409 Conflict Error
    else Khung giờ hợp lệ
        Service->>DB: INSERT INTO bookings (status: PENDING_CONFIRMATION, voucher_id)
        Service->>DB: INSERT INTO booking_services (snapshot price, duration)
        Service->>DB: INSERT INTO booking_status_logs
        
        alt Cần đặt cọc
            Service->>DB: INSERT INTO payments (status: PENDING)
            Service->>DB: COMMIT TRANSACTION
            Service->>Gateway: Tạo Payment URL (VNPay)
            Gateway-->>Service: Payment URL
            Service-->>Controller: Trả về Booking + Payment URL
            Controller-->>Client: 201 Created + Redirect URL
        else Không cần đặt cọc
            Service->>DB: COMMIT TRANSACTION
            Service-->>Controller: Trả về Booking (status: PENDING_CONFIRMATION)
            Controller-->>Client: 201 Created (Booking Success)
        end
    end
```

### Chi tiết giải thích từng bước (Why & How):

#### Bước 1: Authentication (Xác thực người dùng)
- **Hành động:** Kiểm tra header `Authorization: Bearer <token>`. Giải mã JWT để lấy `user_id`.
- **Lý do:** Xác định chính xác danh tính người gọi API. Nếu không có token hoặc token hết hạn, lập tức trả về `401 Unauthorized`.

#### Bước 2: Authorization & Customer Check (Kiểm tra quyền và trạng thái khách)
- **Hành động:** Query bảng `users` với `user_id` vừa lấy. Kiểm tra `status == 'ACTIVE'`. Đếm số lượng booking đang `PENDING` trong ngày của khách.
- **Lý do:** Thực thi **BR001** và **BR007**. Nếu tài khoản bị khóa hoặc đã đặt quá 2 đơn trong ngày, trả về `403 Forbidden` hoặc `400 Bad Request`.

#### Bước 3: Request Payload Validation (Kiểm tra dữ liệu đầu vào)
- **Hành động:** Sử dụng thư viện validation (như Zod, Joi hoặc class-validator) để kiểm tra các trường: `service_ids` (mảng không rỗng), `barber_id`, `booking_date` (YYYY-MM-DD), `start_time` (HH:mm).
- **Lý do:** Loại bỏ ngay các request rác, sai định dạng trước khi thực hiện các câu truy vấn phức tạp vào DB.

#### Bước 4: Kiểm tra trạng thái Barber & Ca làm việc
- **Hành động:** Query bảng `barbers` và `barber_schedules` theo `barber_id` và `booking_date`.
- **Lý do:** Thực thi **BR003** và **BR008**. Đảm bảo Barber làm việc vào ngày đó. Nếu Barber nghỉ, trả về `400 Bad Request: Barber is not available on this date`.

#### Bước 5: Fetch Services & Tính toán thông số cốt lõi
- **Hành động:** Query bảng `services` với danh sách `service_ids`. Kiểm tra tất cả phải `ACTIVE`. Phân biệt rõ dịch vụ Barber và dịch vụ Spa.
- **Tính toán:**
  - `total_duration = sum(service.duration)`
  - `spa_duration = sum(spa_service.duration)`
  - `barber_occupied_time = total_duration - spa_duration`
  - `total_price = sum(service.price)`
  - `deposit_amount = (total_price >= 200000 || user.no_show_count >= 1) ? total_price * 0.3 : 0`
- **Lý do:** **Tuyệt đối không lấy giá và thời gian từ FE** để chống modify payload. Đồng thời tính *Barber Occupied Time* phục vụ check slot (BR011).

#### Bước 6: Kiểm tra giới hạn ca làm việc (Shift Boundary Check)
- **Hành động:** So sánh `start_time` và `end_time` vừa tính với giờ mở/đóng ca của Barber trong ngày.
- **Lý do:** Thực thi **BR008**. Ví dụ ca làm việc kết thúc lúc 20:00, khách chọn slot 19:30 cho combo dịch vụ dài 60 phút (xong lúc 20:30) -> Từ chối đặt lịch vì vượt quá giờ làm việc.

#### Bước 7: Mở Transaction & Khóa dòng chống Race Condition (Tối quan trọng)
- **Hành động:** 
  - *Lưu ý Random Barber:* Nếu khách chọn "Ngẫu nhiên", Backend sẽ dùng lệnh SELECT thông thường để tìm 1 thợ rảnh khớp với Slot trước, gán `barber_id` thợ đó vào bộ nhớ tạm.
  - Bắt đầu DB Transaction (`BEGIN`). Chạy câu lệnh lấy danh sách booking của Barber (đã chọn hoặc vừa gán) trong ngày kèm mệnh đề khóa dòng:  
    `SELECT * FROM bookings WHERE barber_id = :barberId AND booking_date = :date AND status IN ('PENDING', 'PENDING_CONFIRMATION', 'CONFIRMED', 'WAITING_PAYMENT', 'IN_PROGRESS') FOR UPDATE;`
- **Lý do:** **Chống Race Condition (Hai người cùng bấm đặt 1 slot tại cùng 1 mili-giây).** Mệnh đề `FOR UPDATE` khóa các dòng lịch của Barber lại, các request đến sau buộc phải chờ request trước xử lý xong.

#### Bước 8: Kiểm tra xung đột thời gian (Overlap Check)
- **Hành động:** Duyệt qua danh sách bookings vừa lấy, kiểm tra xem đoạn `[start_time, end_time)` của đơn mới có giao cắt với `[existing.start_time, existing.end_time)` của bất kỳ đơn nào không.  
  *Công thức kiểm tra Overlap:* `(new_start < existing_end) AND (new_end > existing_start)`
- **Lý do:** Thực thi **BR006**. Nếu phát hiện overlap -> `ROLLBACK` transaction ngay lập tức và trả về `409 Conflict: Khung giờ này vừa có khách hàng khác đặt, vui lòng chọn khung giờ khác`.

#### Bước 9: Ghi nhận dữ liệu vào Database (Insert Records)
- **Hành động:**
  - Insert vào bảng `bookings` (Trạng thái mặc định: `PENDING_CONFIRMATION` hoặc `WAITING_PAYMENT` nếu có cọc). Nếu có `voucher_id`, ghi nhận vào đơn. Thông tin liên hệ lấy từ payload (nếu có chỉnh sửa) thay vì users gốc.
  - Loop duyệt `service_ids` để insert từng dòng vào `booking_services` kèm giá và thời lượng snapshot.
  - Insert dòng ghi nhận vào `booking_status_logs` (Hành động: `CREATE_BOOKING`, Người thực hiện: `user_id`).
- **Lý do:** Khởi tạo đơn chờ xác nhận. Voucher chưa trừ tiền để đề phòng In-Progress phát sinh dịch vụ.

#### Bước 10: Xử lý Đặt cọc (nếu có)
- **Hành động:** Nếu `deposit_amount > 0`:
  - Insert vào bảng `payments` (Trạng thái `PENDING`, số tiền `deposit_amount`).
  - Gọi SDK/API của cổng thanh toán (VNPay/MoMo) để sinh đường dẫn thanh toán (`payment_url`).
- **Lý do:** Thực thi **BR009**. Chuẩn bị link cho Frontend chuyển hướng khách đi thanh toán.

#### Bước 11: Commit Transaction & Trigger Asynchronous Tasks
- **Hành động:**
  - Chạy lệnh `COMMIT` để chính thức lưu thay đổi vào Database.
  - Gửi sự kiện (Event / Message Queue) để xử lý bất đồng bộ: Gửi thông báo (Notification/SMS/Email) cho Khách hàng, Barber và Lễ tân; Bật cronjob đếm ngược 10 phút hủy đơn nếu chưa thanh toán cọc (**BR010**).
- **Lý do:** Việc commit xong mới gửi thông báo để tránh trường hợp gửi SMS thành công nhưng DB lại lỗi Rollback. Các tác vụ thông báo chạy bất đồng bộ giúp API phản hồi về cho Client cực kỳ nhanh (< 300ms).

---

## 7. Frontend Processing (Quy trình xử lý & Trạng thái UI)

Giao diện Đặt lịch là nơi tương tác trực tiếp với khách hàng. Trang Booking phải được thiết kế theo dạng **Bước tuần tự (Step-by-Step Wizard)** hoặc **Form tương tác thông minh (Reactive Form)**. Dưới đây là luồng phản ứng chi tiết cho từng hành động của người dùng:

```mermaid
stateDiagram-v2
    [*] --> Step1_SelectServices: Vào trang Booking
    
    state Step1_SelectServices {
        [*] --> LoadingServices: Fetch API /services
        LoadingServices --> DisplayServices: Success
        DisplayServices --> UpdatingTotals: User tick/untick dịch vụ
        UpdatingTotals --> DisplayServices: Tính lại Total Price & Duration
    }
    
    Step1_SelectServices --> Step2_SelectBarber: Đã chọn >= 1 dịch vụ
    
    state Step2_SelectBarber {
        [*] --> LoadingBarbers: Fetch API /barbers
        LoadingBarbers --> DisplayBarbers: Success
        DisplayBarbers --> BarberSelected: User chọn thợ (hoặc Ngẫu nhiên)
    }
    
    Step2_SelectBarber --> Step3_SelectTime: Đã chọn Barber
    
    state Step3_SelectTime {
        [*] --> DateSelected: Mặc định chọn Hôm nay (Today)
        DateSelected --> LoadingSlots: Fetch /available-slots(barber, date, duration)
        LoadingSlots --> DisplaySlots: Success (Disable slot trống nhưng không đủ duration)
        DisplaySlots --> SlotSelected: User click chọn 1 Slot
    }
    
    Step3_SelectTime --> Step4_ConfirmAndPay: Đã chọn Slot
    
    state Step4_ConfirmAndPay {
        [*] --> InputNoteAndImage: Nhập ghi chú / Tải ảnh mẫu
        InputNoteAndImage --> SelectVoucher: Khách chọn Mã Voucher (Lưu ID)
        SelectVoucher --> CheckFormValid: Kiểm tra toàn bộ điều kiện
        CheckFormValid --> SubmitDisabled: Chưa hợp lệ (Thiếu slot/dịch vụ)
        CheckFormValid --> SubmitEnabled: Hợp lệ -> Mở khóa nút Đặt lịch
    }
    
    SubmitEnabled --> Submitting: User click Đặt lịch
    Submitting --> API_Error: Lỗi 400/409/500
    API_Error --> DisplaySlots: Nếu lỗi 409 (Trùng slot) -> Load lại slot mới
    
    Submitting --> API_Success: Thành công 201/210
    API_Success --> RedirectGateway: Có cọc -> Chuyển hướng VNPay/MoMo
    API_Success --> SuccessScreen: Không cọc -> Chuyển màn hình Thành công
```

### 7.1. Phản ứng của UI khi thay đổi các điều kiện (Reactivity Rules)

Đây là các quy tắc bắt buộc Frontend phải code để đảm bảo tính logic và không gây lỗi khi gửi lên Backend:

1. **Khi người dùng thêm hoặc bớt Dịch vụ (Change Services):**
   - Tức thì tính toán lại `totalDuration` và `totalPrice`.
   - **Hành động bắt buộc:** Khi `totalDuration` thay đổi, danh sách các slot trống đã render ở Bước 3 có thể không còn đúng (vì thời lượng dài hơn cần slot trống dài hơn). Do đó, FE buộc phải **reset lại Slot đã chọn (`selectedSlot = null`)** và tự động gọi lại API lấy danh sách slot mới phù hợp với thời lượng mới.
2. **Khi người dùng đổi Thợ cắt tóc (Change Barber):**
   - **Hành động bắt buộc:** Mỗi thợ có một lịch làm việc và lịch đặt riêng. Lập tức **reset lại Slot đã chọn (`selectedSlot = null`)** và trigger gọi lại API `GET /available-slots` theo ID của Barber mới.
3. **Khi người dùng đổi Ngày cắt tóc (Change Date):**
   - **Hành động bắt buộc:** **Reset lại Slot đã chọn (`selectedSlot = null`)** và gọi lại API `GET /available-slots` theo Ngày mới.
4. **Quy tắc hiển thị Khung giờ (Slot Display Rule):**
   - Các khung giờ trả về từ API nên chia theo nấc 15 phút hoặc 30 phút (VD: 08:00, 08:30, 09:00...).
   - Nếu slot nào đã có người đặt, hiển thị trạng thái `Đã kín (Booked)` và `disabled` (không cho click, làm mờ màu sắc).
   - Nếu slot trống nhưng **phần thời gian trống còn lại không đủ** cho `totalDuration` (VD: trống từ 11:30 đến 12:00 là 30 phút, nhưng gói cắt tóc của khách dài 45 phút), slot 11:30 cũng phải bị `disabled` kèm tooltip: *Không đủ thời gian cho combo dịch vụ đã chọn*.
5. **Quy tắc khóa nút Submit (Button Disable Condition):**
   - Nút **"Xác nhận Đặt lịch"** bắt buộc ở trạng thái `disabled` (mờ, không cho bấm) nếu thuộc một trong các trường hợp:
     - Chưa chọn dịch vụ nào (`selectedServices.length === 0`).
     - Chưa chọn Barber (`!selectedBarber`).
     - Chưa chọn Ngày hoặc Khung giờ (`!selectedDate || !selectedSlot`).
     - Đang trong trạng thái gọi API (`isSubmitting === true`).
     - Có lỗi validation chưa xử lý (VD: file ảnh > 5MB).

---

## 8. API Contract (Đặc tả Giao tiếp API)

*Lưu ý: Vì đây là đồ án tốt nghiệp, các API sẽ không có version (bỏ `/v1`). Hãy dùng `/api/...` thay vì `/api/v1/...` như trong các ví dụ dưới đây.*

Frontend sẽ giao tiếp với Backend thông qua các endpoint chuẩn RESTful dưới đây. (Tất cả yêu cầu Header: `Authorization: Bearer <jwt_token>`).

### 8.1. `GET /api/v1/services`
- **Mục đích:** Lấy danh sách toàn bộ dịch vụ đang hoạt động của salon để hiển thị cho khách chọn.
- **Query Params:** `?status=ACTIVE`
- **Response Data (200 OK):**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": 1,
        "name": "Cắt tóc kiểu Vintage Fade",
        "description": "Tạo kiểu fade chuyên nghiệp, cạo viền sắc nét",
        "price": 150000,
        "duration": 45,
        "image_url": "https://cdn.barber.com/services/fade.jpg",
        "category": "HAIRCUT"
      }
    ]
  }
  ```

### 8.2. `GET /api/v1/barbers`
- **Mục đích:** Lấy danh sách thợ cắt tóc đang làm việc tại salon (kèm thông tin đánh giá, kinh nghiệm).
- **Query Params:** `?status=ACTIVE&date=2026-07-08` (Tùy chọn lọc thợ có làm việc trong ngày).
- **Response Data (200 OK):**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": 10,
        "full_name": "Alexander Trần (Master Barber)",
        "avatar_url": "https://cdn.barber.com/barbers/alex.jpg",
        "rating": 4.9,
        "experience_years": 5,
        "specialties": ["Classic Fade", "Pompadour", "Beard Trim"]
      }
    ]
  }
  ```

### 8.3. `GET /api/v1/bookings/available-slots`
- **Mục đích:** Lấy danh sách các khung giờ trống của 1 Barber trong 1 ngày cụ thể, đã được Backend tính toán loại trừ các ca trùng và kiểm tra đủ thời lượng cho dịch vụ.
- **Query Params:**
  - `barber_id`: ID của Barber (`barbers.id`, Required).
  - `date`: Ngày cắt tóc định dạng `YYYY-MM-DD` (Required).
  - `duration`: Tổng thời gian dịch vụ tính bằng phút (Required, VD: `45`).
- **Response Data (200 OK):**
  ```json
  {
    "success": true,
    "message": "Lấy danh sách khung giờ trống thành công",
    "data": {
      "barber_id": 10,
      "date": "2026-07-08",
      "shift_start": "08:30",
      "shift_end": "20:00",
      "slot_interval_minutes": 30,
      "slots": [
        { "time": "08:30", "is_available": true, "reason": null },
        { "time": "09:00", "is_available": true, "reason": null },
        { "time": "09:30", "is_available": false, "reason": "BOOKED" },
        { "time": "10:00", "is_available": false, "reason": "BOOKED" },
        { "time": "10:30", "is_available": false, "reason": "INSUFFICIENT_DURATION" },
        { "time": "11:00", "is_available": true, "reason": null }
      ]
    }
  }
  ```

### 8.4. `POST /api/v1/bookings`
- **Mục đích:** Gửi yêu cầu tạo đơn đặt lịch cắt tóc.
- **Request Body:**
  ```json
  {
    "service_ids": [1, 3],
    "barber_id": 10,
    "booking_date": "2026-07-08",
    "start_time": "11:00",
    "payment_method": "BANK_TRANSFER",
    "voucher_id": null,
    "customer_name": "Nguyễn Văn A",
    "customer_phone": "0987654321",
    "note": "Cắt ngắn hai bên, để phần đỉnh dài 5cm giúp mình nhé"
  }
  ```
- **Response Data (201 Created - Trường hợp CÓ yêu cầu đặt cọc):**
  ```json
  {
    "success": true,
    "message": "Đơn đặt lịch đã được tạo. Vui lòng hoàn tất thanh toán tiền cọc trong thời gian quy định.",
    "data": {
      "id": 106,
      "booking_code": "VFB-20260708-8899",
      "customer_id": 12,
      "barber_id": 10,
      "customer_name": "Nguyễn Văn A",
      "customer_phone": "0987654321",
      "booking_date": "2026-07-08",
      "start_time": "14:00:00",
      "end_time": "15:15:00",
      "total_duration": 75,
      "total_amount": 300000,
      "deposit_amount": 90000,
      "status": "PENDING_CONFIRMATION",
      "payment_status": "UNPAID",
      "note": null,
      "payment_url": "https://gateway.payment.vn/checkout?token=xyz_abc123456789...",
      "created_at": "2026-07-08T00:45:00.000Z"
    }
  }
  ```
- **Response Data (201 Created - Trường hợp KHÔNG cần đặt cọc):**
  ```json
  {
    "success": true,
    "message": "Đặt lịch cắt tóc thành công!",
    "data": {
      "id": 105,
      "booking_code": "VFB-20260708-8899",
      "customer_id": 12,
      "barber_id": 10,
      "customer_name": "Nguyễn Văn A",
      "customer_phone": "0987654321",
      "booking_date": "2026-07-08",
      "start_time": "11:00:00",
      "end_time": "11:45:00",
      "total_duration": 45,
      "total_amount": 150000,
      "deposit_amount": 0,
      "status": "PENDING_CONFIRMATION",
      "payment_status": "UNPAID",
      "note": "Cắt ngắn hai bên, để phần đỉnh dài 5cm giúp mình nhé",
      "payment_url": null,
      "created_at": "2026-07-08T00:45:00.000Z"
    }
### 8.5. Các API Dành cho Vận Hành (Lễ tân/Admin)
1. **Xác nhận đơn:** `PUT /api/v1/bookings/:id/confirm`
   - Chuyển trạng thái sang `CONFIRMED`.
2. **Phát sinh dịch vụ:** `PUT /api/v1/bookings/:id/add-service`
   - Body: `{ "new_service_ids": [...] }`. Yêu cầu Backend check Overlap lại trước khi thêm.
3. **Hoàn thành / Checkout:** `POST /api/v1/bookings/:id/checkout`
   - Backend tính toán: `Total - Cọc - Voucher(nếu còn hợp lệ)` và xuất hóa đơn.

> [!NOTE]
> **Chuẩn hóa Error Response & Mã lỗi:**  
> Toàn bộ cấu trúc JSON khi trả về lỗi cùng danh sách mã `error_code` chuẩn hóa được quy định chi tiết tại **[Mục 11. Các trường hợp lỗi](#11-các-trường-hợp-lỗi-error-handling--edge-cases)** ngay bên dưới.

---


## 9. FE State Management (Quản lý Trạng thái phía Giao diện)

Để đảm bảo hiệu năng và dễ bảo trì, việc phân loại và quản lý state trên Frontend cần tuân thủ bảng phân định dưới đây:

| Tên State | Loại State | Công cụ quản lý | Nguồn gốc & Cách xử lý |
| :--- | :--- | :--- | :--- |
| **`servicesList`** | Server Cache | **TanStack Query** (`useQuery`) | Lấy từ API `GET /services`. Tự động cache lại, không lưu vào useState để tránh duplicate state. |
| **`barbersList`** | Server Cache | **TanStack Query** (`useQuery`) | Lấy từ API `GET /barbers`. Cache lại để render danh sách thợ. |
| **`availableSlots`** | Server Cache | **TanStack Query** (`useQuery`) | Lấy từ API `GET /available-slots`. **Query này phụ thuộc (dependent query)** vào `selectedBarber`, `selectedDate`, và `totalDuration`. |
| **`selectedServices`** | Client UI State | **React Hook Form** / `useState` | Lưu mảng các đối tượng dịch vụ hoặc ID mà user đã tick chọn. |
| **`selectedBarber`** | Client UI State | **React Hook Form** / `useState` | Lưu ID của Barber được chọn. Khi thay đổi -> trigger reset `selectedSlot`. |
| **`selectedDate`** | Client UI State | **React Hook Form** / `useState` | Lưu ngày được chọn (mặc định là ngày hôm nay `dayjs().format('YYYY-MM-DD')`). |
| **`selectedSlot`** | Client UI State | **React Hook Form** / `useState` | Lưu chuỗi giờ bắt đầu được chọn (VD: `"11:00"`). |
| **`note`** | Client Form State | **React Hook Form** | Quản lý bởi `register('note')` của React Hook Form. |
| **`selectedVoucherId`** | Client UI State | **React Hook Form** / `useState` | Lưu mã voucher mà khách hàng đã chọn. Không trừ tiền ở FE. |
| **`previewImage`** | Client UI State | `useState` | URL blob local (sinh ra từ `URL.createObjectURL(file)`) dùng để hiển thị ảnh preview ngay khi user vừa tải ảnh mẫu lên. |
| **`totalDuration`** | Derived State (State phái sinh) | **Tự tính (useMemo)** | **Không dùng `useState`**. Tự động tính toán bằng `useMemo`: <br>`selectedServices.reduce((acc, curr) => acc + curr.duration, 0)`. |
| **`totalPrice`** | Derived State | **Tự tính (useMemo)** | **Không dùng `useState`**. Tự động tính toán bằng `useMemo`: <br>`selectedServices.reduce((acc, curr) => acc + curr.price, 0)`. |
| **`depositAmount`** | Derived State | **Tự tính (useMemo)** | Tự động tính: Nếu `totalPrice >= 200000` -> `totalPrice * 0.3`, ngược lại là `0`. *(Lưu ý: Đây là số tính dự kiến để hiển thị cho user biết, số chính thức vẫn do BE quyết định).* |
| **`isSubmitting`** | Server Mutation State | **TanStack Query** (`useMutation`) | Lấy từ cờ `isPending` của `useCreateBooking` mutation. Dùng để xoay spinner và lock nút Submit. |

---

## 10. React Query (Hướng dẫn chuẩn hóa Custom Hook)

Toàn bộ việc gọi API trong chức năng Booking bắt buộc phải được đóng gói vào các Custom Hook trong file `src/hooks/useBooking.ts` theo đúng kiến trúc của dự án.

### 10.1. Cấu trúc Custom Hook chuẩn (`useBooking.ts`)

```typescript
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getServicesApi, getBarbersApi, getAvailableSlotsApi, createBookingApi } from "../services/booking.service";
import { ICreateBookingPayload } from "../types/booking.type";

// 1. Hook lấy danh sách dịch vụ
export const useServices = () => {
  return useQuery({
    queryKey: ["services", "ACTIVE"],
    queryFn: () => getServicesApi({ status: "ACTIVE" }),
    staleTime: 1000 * 60 * 60, // Cache 1 tiếng vì dịch vụ rất ít khi thay đổi
  });
};

// 2. Hook lấy danh sách thợ cắt tóc
export const useBarbers = (date?: string) => {
  return useQuery({
    queryKey: ["barbers", date],
    queryFn: () => getBarbersApi({ status: "ACTIVE", date }),
    staleTime: 1000 * 60 * 15, // Cache 15 phút
  });
};

// 3. Hook lấy danh sách Slot trống (Dependent Query - Chỉ gọi khi có đủ tham số)
export const useAvailableSlots = (barberId: number | null, date: string | null, duration: number) => {
  return useQuery({
    // QueryKey bắt buộc chứa đủ 3 tham số. Khi 1 trong 3 đổi -> React Query tự động fetch lại API!
    queryKey: ["availableSlots", barberId, date, duration],
    queryFn: () => getAvailableSlotsApi(barberId!, date!, duration),
    // Chỉ kích hoạt gọi API khi đã chọn Barber, Ngày và có ít nhất 1 dịch vụ (duration > 0)
    enabled: Boolean(barberId) && Boolean(date) && duration > 0,
    staleTime: 0, // Luôn lấy slot mới nhất, không cache lâu để tránh đặt trùng
  });
};

// 4. Hook tạo đơn Booking (Mutation)
export const useCreateBooking = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ICreateBookingPayload) => createBookingApi(payload),
    onSuccess: () => {
      // Khi đặt lịch thành công, bắt buộc phải invalidate lại lịch trống của thợ đó
      // để nếu có mở lại trang đặt lịch thì slot đó đã bị đánh dấu là BOOKED
      queryClient.invalidateQueries({ queryKey: ["availableSlots"] });
      // Invalidate danh sách booking cá nhân của user để cập nhật trang "Lịch sử đặt lịch"
      queryClient.invalidateQueries({ queryKey: ["myBookings"] });
    },
  });
};
```

---

## 11. Các trường hợp lỗi (Error Handling & Edge Cases)

Hệ thống phải xử lý mượt mà tất cả các kịch bản lỗi dưới đây. Backend luôn trả về đúng mã HTTP Status Code kèm cấu trúc JSON chuẩn; Frontend bắt lỗi và hiển thị thông báo thân thiện (qua Toast/Snackbar hoặc Modal) cho người dùng.

### 11.1. Cấu Trúc Chuẩn Error Response từ Backend
Mọi HTTP response báo lỗi từ Backend sẽ luôn tuân thủ cấu trúc JSON sau:
```json
{
  "success": false,
  "error_code": "SLOT_ALREADY_BOOKED",
  "message": "Khung giờ này vừa có khách hàng khác đặt thành công cách đây ít giây, vui lòng chọn khung giờ khác!"
}
```

### 11.2. Bảng Phân Định Mã Lỗi & Xử Lý Phía Frontend/Backend

| Trường hợp lỗi (Edge Case) | HTTP Status (BE) | Mã lỗi (`error_code`) | Phản ứng & Xử lý phía Frontend (UI/UX) |
| :--- | :--- | :--- | :--- |
| **Dữ liệu gửi lên sai định dạng** | `400 Bad Request` | `VALIDATION_ERROR` | Hiển thị lỗi validation ngay dưới input tương ứng hoặc Toast: *Vui lòng kiểm tra lại thông tin nhập vào (định dạng ngày, giờ, dịch vụ).* |
| **Đặt lịch trong quá khứ / gần** | `400 Bad Request` | `PAST_TIME_BOOKING` | Hiển thị Toast cảnh báo: *Khung giờ đã chọn trôi qua hoặc nằm trong khoảng 30 phút tới. Vui lòng chọn khung giờ khác.* |
| **Đặt lịch vượt quá số ngày cho phép** | `400 Bad Request` | `MAX_ADVANCE_DAYS_EXCEEDED` | Hiển thị Toast cảnh báo: *Bạn chỉ có thể đặt lịch trước tối đa 14 ngày.* |
| **Đặt vượt quá 2 đơn/ngày (BR007)** | `400 Bad Request` | `MAX_DAILY_BOOKING_REACHED` | Hiển thị Toast cảnh báo: *Bạn đã có 2 lịch hẹn trong ngày hôm nay. Vui lòng hoàn thành hoặc hủy lịch cũ trước khi đặt thêm.* |
| **Hết thợ rảnh (Khách chọn Ngẫu nhiên)** | `400 Bad Request` | `NO_BARBER_AVAILABLE` | Hiển thị Toast cảnh báo: *Rất tiếc, hiện không có thợ nào rảnh trong khung giờ bạn chọn. Vui lòng chọn khung giờ khác.* |
| **Barber đột xuất nghỉ phép/Nghỉ việc** | `400 Bad Request` | `BARBER_UNAVAILABLE` | Hiển thị thông báo xin lỗi. **Tự động gọi lại `refetch()` danh sách Barber**, reset `selectedBarber` và yêu cầu khách chọn thợ khác. |
| **Dịch vụ đã bị ngừng cung cấp (BR002)**| `400 Bad Request` | `SERVICE_INACTIVE` | Hiển thị thông báo dịch vụ không còn tồn tại. Load lại danh sách dịch vụ mới từ server. |
| **Vượt quá ca làm việc (BR008)** | `400 Bad Request` | `OUTSIDE_WORKING_SHIFT` | Hiển thị Toast cảnh báo: *Tổng thời lượng dịch vụ vượt ra ngoài ca làm việc của thợ cắt tóc.* |
| **Hết hạn Token / Chưa đăng nhập** | `401 Unauthorized` | `UNAUTHORIZED` | Hiển thị Modal thông báo hết phiên đăng nhập. Lưu lại state trang Booking vào `sessionStorage`, chuyển hướng user sang trang Login. |
| **Tài khoản Khách bị khóa / Ban** | `403 Forbidden` | `ACCOUNT_BLOCKED` | Hiển thị Alert Box cảnh báo tài khoản bị tạm khóa do vi phạm quy định salon. Disable toàn bộ form đặt lịch. |
| **Xung đột lịch - Slot bị nẫng tay trên (BR006)** | `409 Conflict` | `SLOT_ALREADY_BOOKED` | **Đây là lỗi phổ biến nhất.** Hiển thị Modal/Toast: *Rất tiếc, khung giờ này vừa được khách hàng khác đặt thành công cách đây ít giây!* <br>**Hành động FE:** Tự động gọi `queryClient.invalidateQueries(["availableSlots"])` để load lại lưới slot mới nhất, highlight các slot còn trống để khách chọn lại ngay. |
| **Mất kết nối mạng / Server sập** | `0 / 500 / 504` | `INTERNAL_SERVER_ERROR` | Hiển thị Toast màu đỏ: *Không thể kết nối đến máy chủ hoặc máy chủ gặp sự cố. Vui lòng thử lại sau.* Giữ nguyên dữ liệu form. |
| **Lỗi tạo link thanh toán VNPay/MoMo** | `502 Bad Gateway` | `PAYMENT_GATEWAY_ERROR` | Đơn booking đã tạo trong DB bị Rollback hoặc chuyển trạng thái `PAYMENT_FAILED`. Báo lỗi cho khách: *Cổng thanh toán đang bảo trì, vui lòng thử lại sau hoặc chọn thanh toán tại quán.* |
| **Khách hủy thanh toán cọc trên cổng** | Return URL | `vnp_ResponseCode != 00` | Khi cổng thanh toán redirect về trang `BookingResultPage` với mã lỗi, FE gọi API thông báo cho BE để giải phóng Slot, hiển thị trang: *Bạn đã hủy thanh toán đặt cọc. Đơn đặt lịch đã bị hủy.* Kèm nút "Đặt lại ngay". |
| **Thêm dịch vụ bị lấn giờ (Giai đoạn 13)** | `409 Conflict` | `ADD_SERVICE_CONFLICT` | Chỉ xuất hiện ở App Lễ tân. Hiển thị Modal: *Thời gian thêm dịch vụ bị trùng với lịch của khách tiếp theo.* Lễ tân xử lý thương lượng. |

---

## 12. Transaction & Tính toàn vẹn dữ liệu (ACID)

Vì chức năng Booking có sự tương tác trực tiếp tới lịch làm việc và tiền bạc, Backend **bắt buộc phải bọc toàn bộ bước tạo đơn vào trong một Database Transaction (ACID)**.

### 12.1. Phạm vi của Transaction (Transaction Boundary)
Một Transaction tạo booking bắt đầu từ khi kiểm tra khóa dòng slot trống và kết thúc sau khi đã ghi nhận xong các bảng liên quan:
1. `BEGIN TRANSACTION;`
2. **Khóa dòng (Row-level Locking):** `SELECT ... FOR UPDATE` trên bảng `bookings`.
3. Kiểm tra Overlap logic trong bộ nhớ.
4. `INSERT INTO bookings ...`
5. `INSERT INTO booking_services ...` (Nhiều dòng tùy số lượng dịch vụ).
6. `INSERT INTO booking_status_logs ...`
7. `INSERT INTO payments ...` (Nếu có đặt cọc).
8. `COMMIT TRANSACTION;` (Hoặc `ROLLBACK TRANSACTION;` nếu bất kỳ câu lệnh nào từ 2->7 thất bại).

### 12.2. Khi nào COMMIT? Khi nào ROLLBACK?
- **COMMIT (Xác nhận lưu):** Chỉ thực hiện khi **TẤT CẢ** các lệnh `INSERT` vào các bảng trên đều thành công 100% và không có bất kỳ xung đột khung giờ nào xảy ra.
- **ROLLBACK (Hoàn tác toàn bộ):** Thực hiện ngay lập tức nếu xảy ra một trong các biến cố:
  - Phát hiện xung đột khung giờ (Overlap) tại Bước 8.
  - Lỗi vi phạm ràng buộc khóa ngoại (Foreign Key Constraint Violation) - VD: `service_id` hoặc `barber_id` không tồn tại trong DB.
  - Lỗi đứt kết nối Database hoặc lỗi hết dung lượng ổ cứng trong quá trình `INSERT`.
  - Lỗi khi gọi khởi tạo giao dịch bên cổng thanh toán (Nếu thiết kế yêu cầu phải có link payment mới commit).
- **Ý nghĩa ACID:** Nếu đang insert đến bảng `booking_services` thứ 3 mà hệ thống sập hoặc lỗi, toàn bộ đơn booking trong bảng `bookings` và các dịch vụ trước đó sẽ tự động bị xóa sạch như chưa từng tồn tại. Đảm bảo Database không bao giờ có "đơn hàng rác" (đơn có booking nhưng không có dịch vụ, hoặc đơn không có lịch sử trạng thái).

---

## 13. Quy trình Vận hành Thực tế (Giai đoạn 10 - 14)

Các bước vận hành thực tế tại salon sau khi khách hàng đặt lịch thành công:

### 13.1. Giai đoạn 10: Xác nhận lịch (Pending Confirmation)
- Lễ tân/Admin xem danh sách booking đang chờ trên hệ thống.
- **Xác nhận thành công:** Kiểm tra thông tin, bấm Xác nhận -> Trạng thái chuyển thành `CONFIRMED`, hệ thống gửi Email/Notif báo cho khách hàng.
- **Xử lý quá thời gian chờ (Cronjob):** 
  - Hệ thống liên tục quét các đơn `PENDING_CONFIRMATION` chưa xử lý. Áp dụng mốc thời gian dựa vào khoảng cách tới giờ bắt đầu (`start_time` - thời điểm tạo đơn):
    - **Trường hợp 1 (Tạo đơn khi còn > 2 giờ nữa là tới hẹn):** Lễ tân có tối đa 2 giờ để xử lý. Sau 2 giờ gửi cảnh báo. Sau 3 giờ không xử lý -> **Auto Cancelled**.
    - **Trường hợp 2 (Tạo đơn khi còn < 2 giờ nữa là tới hẹn):** Đơn gấp, Lễ tân có tối đa 15 phút xử lý. Sau 15 phút gửi cảnh báo. Sau 30 phút không xử lý -> **Auto Cancelled**.
  - Khi đơn bị Auto Cancelled: 
    - Hoàn cọc 100% (nếu đơn có đặt cọc), cập nhật trạng thái Payment/Refund sang `REFUNDING`/`REFUNDED`.
    - Gửi Notification và Email báo cáo kết quả hủy đơn tới khách hàng (cùng lời xin lỗi do hệ thống quá tải).

### 13.2. Giai đoạn 11: Quản lý Đổi/Hủy lịch
- **Đổi lịch (Reschedule):** Lễ tân có quyền thay đổi Thợ, Ngày, Giờ. Khi thay đổi, API backend sẽ thực hiện lại luồng khóa Slot và check Overlap y hệt như lúc đặt mới.
- **Hủy lịch:** Lễ tân hủy đơn khi khách yêu cầu.
  - Hủy trước 24h: Khách được hoàn 100% tiền cọc.
  - Hủy dưới 24h: Khách bị mất cọc (Theo chính sách tiệm).

### 13.3. Giai đoạn 12: Check-in tại tiệm
- **Đến sớm (Arrived Early):** Lễ tân ghi nhận trạng thái đến sớm. Nếu đến sớm (trong vòng 30 phút) và thợ đang rảnh/đã làm xong cho khách trước, Lễ tân có thể cho khách check-in và vào làm luôn, trạng thái chuyển `IN_PROGRESS`. Nếu thợ đang bận thì mời khách đợi ở khu vực chờ.
- **Đúng giờ:** Đưa khách vào ghế, trạng thái chuyển `IN_PROGRESS`.
- **Đến muộn (< 15 phút):** Lễ tân cảnh báo thợ. Có thể linh động cắt bớt bước phụ (như gội, massage).
- **No-show (Muộn > 15 phút không đến):** Lễ tân đánh dấu `NO_SHOW`. Khách mất cọc. Tăng biến đếm vi phạm của khách để phạt ở những lần đặt sau.

### 13.4. Giai đoạn 13: Phát sinh dịch vụ (In-Progress)
- Khi đang cắt, khách muốn làm thêm dịch vụ (VD: Nhuộm).
- Lễ tân thêm dịch vụ vào đơn trên hệ thống.
- **Validation lấn giờ:** Backend tính `end_time` hiện tại + `thời_lượng_dịch_vụ_mới`. Sau đó lấy khoảng thời gian dôi ra check overlap với `start_time` của đơn đặt kế tiếp của chính thợ đó. Nếu bị lấn giờ -> Backend báo lỗi `ADD_SERVICE_CONFLICT`.
- **Hướng xử lý:** 
  - Nếu khách kế tiếp đang ở quán, Lễ tân thương lượng trực tiếp xin khách kế tiếp chờ thêm một chút.
  - Nếu khách kế tiếp vừa mới đặt đơn xong, Lễ tân có thể gọi điện để xin lùi giờ.
  - Nếu không thể lùi, Lễ tân từ chối khéo hoặc chuyển khách hiện tại sang thợ hóa chất khác.

### 13.5. Giai đoạn 14: Hoàn thành & Thanh toán (Checkout)
- Khi dịch vụ hoàn tất, Lễ tân thực hiện checkout.
- **Áp dụng Voucher:** Nếu đơn có mã voucher (đã lưu ở bước 7), hệ thống kiểm tra lại tính hợp lệ lần cuối (vì dịch vụ có thể bị thêm/bớt ở GĐ 13 làm thay đổi điều kiện voucher). Nếu hợp lệ, trừ trực tiếp vào tổng tiền thực tế. *Lưu ý: Nếu khách hủy bớt dịch vụ khiến tổng bill thấp hơn điều kiện Voucher, hệ thống tự động gỡ Voucher. Lễ tân có thể hỗ trợ khách chuyển qua dùng Voucher khác nếu thỏa mãn điều kiện.*
- **Tính tiền:** `Số tiền khách cần trả = Tổng tiền thực tế - Giảm giá Voucher - Tiền đã cọc`.
- Khách hàng thanh toán, hệ thống xuất hóa đơn và tự động gửi email/app notif mời khách hàng đánh giá (Review).

---

## 14. Notification System (Hệ thống Thông báo)

Sau khi Transaction đã `COMMIT` thành công, hệ thống chuyển sang xử lý bất đồng bộ (Asynchronous Event) để gửi thông báo tới các bên liên quan, đảm bảo tính kết nối và chuẩn bị tốt nhất cho buổi dịch vụ.

| Đối tượng nhận | Kênh thông báo (Channels) | Thời điểm gửi | Nội dung thông báo mẫu |
| :--- | :--- | :--- | :--- |
| **Khách hàng (Customer)** | - In-app Notification (Chuông báo trên Web/App).<br>- Email xác nhận. | Ngay sau khi đặt lịch thành công (hoặc sau khi thanh toán cọc thành công). | *🎉 Đặt lịch thành công! Mã đơn: #VFB-8899. Thợ phục vụ: Alexander Trần. Thời gian: 11:00 - Ngày 08/07/2026. Vui lòng đến trước 5 phút để được phục vụ tốt nhất!* |
| **Thợ cắt tóc (Barber)** | - In-app Notification (App dành cho Barber).<br>- Web Socket Real-time Push (hiển thị ngay lên màn hình POS của thợ). | Ngay khi có đơn đặt thành công vào ca làm việc của mình. | *✂️ Bạn có lịch hẹn mới! Khách hàng: Nguyễn Văn A (0987xxx321). Dịch vụ: Cắt tóc Vintage Fade + Gội dưỡng sinh (75 phút). Thời gian: 11:00 - 12:15 hôm nay.* |
| **Lễ tân / Quản lý (Receptionist)** | - Web Socket Real-time Push lên trang Admin Dashboard / Lễ tân.<br>- Âm thanh thông báo ting-ting tại quầy. | Ngay khi có đơn booking mới phát sinh trên toàn hệ thống. | *🔔 [Đơn mới #VFB-8899] Khách Nguyễn Văn A đặt thợ Alexander Trần lúc 11:00. Trạng thái: Đã xác nhận (Đã cọc 75.000đ).* |

---

## 15. Sequence Diagram (Sơ đồ tuần tự tổng thể hệ thống)

Sơ đồ Mermaid dưới đây minh họa sự tương tác toàn diện giữa Khách hàng, Frontend, Backend, Database, Cổng thanh toán và Hệ thống thông báo trong một luồng đặt lịch có đặt cọc thành công:

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Khách hàng
    participant FE as Frontend (React App)
    participant BE as Backend API (Express/Node)
    participant DB as Database (PostgreSQL)
    participant GW as Cổng thanh toán (VNPay)
    participant Notif as Notification Service

    Customer->>FE: 1. Chọn Dịch vụ, Thợ, Ngày, Khung giờ & Nhập Ghi chú
    FE->>FE: 2. Validate Form (React Hook Form) - Enable nút Submit
    Customer->>FE: 3. Click "Xác nhận Đặt lịch"
    FE->>BE: 4. POST /api/v1/bookings (Payload + JWT Token)
    
    rect rgb(240, 248, 255)
        Note over BE,DB: QUY TRÌNH KIỂM TRA & TRANSACTION PHÍA BACKEND
        BE->>BE: 5. Verify Token & Validate Request Schema
        BE->>DB: 6. Kiểm tra User, Barber, Services & Shift
        DB-->>BE: Trả về dữ liệu hợp lệ
        BE->>BE: 7. Tính Total Price, Duration & Deposit (30%)
        
        BE->>DB: 8. BEGIN TRANSACTION & SELECT FOR UPDATE
        DB-->>BE: Khóa dòng lịch của Barber
        BE->>BE: 9. Check Overlap (BR006) -> OK
        
        BE->>DB: 10. INSERT bookings, booking_services, logs, payments
        DB-->>BE: Insert OK
        BE->>DB: 11. COMMIT TRANSACTION
    end
    
    BE->>GW: 12. Yêu cầu tạo URL thanh toán cọc (VNPay)
    GW-->>BE: Trả về Payment URL
    BE-->>FE: 13. 201 Created (Kèm Payment URL & Booking Code)
    
    FE->>Customer: 14. Hiển thị thông báo & Redirect sang VNPay
    Customer->>GW: 15. Thực hiện quét QR / Nhập thẻ thanh toán
    GW-->>Customer: 16. Thanh toán thành công -> Redirect về Return URL
    
    GW-)BE: 17. IPN Webhook (Báo thanh toán thành công 00)
    BE->>DB: 18. Update booking status -> CONFIRMED, payment -> PAID
    
    par Kích hoạt thông báo bất đồng bộ
        BE-)Notif: 19a. Trigger sự kiện Booking Confirmed
        Notif-)Customer: 19b. Gửi Email / SMS xác nhận lịch hẹn
        Notif-)FE: 19c. Push WebSocket báo cho Barber & Lễ tân tại quán
    end
    
    FE->>FE: 20. Invalidate React Query Cache ("myBookings", "availableSlots")
    FE->>Customer: 21. Hiển thị màn hình "Đặt lịch & Thanh toán Thành công!"
```

---

## 16. Developer Checklist (Danh sách kiểm tra khi lập trình)

Dưới đây là checklist chi tiết dành cho lập trình viên. Khi triển khai code tính năng Booking, hãy tick `[x]` vào từng mục sau khi đã hoàn thành và test kỹ:

### 16.1. Backend Developer Checklist
- [ ] **Auth & Guard:** Kiểm tra JWT Token, đảm bảo `user.status == 'ACTIVE'`.
- [ ] **BR007 Check:** Kiểm tra khách hàng chưa có quá 2 đơn `PENDING`/`CONFIRMED` trong ngày.
- [ ] **BR002 & BR003 Check:** Verify toàn bộ `service_ids` và `barber_id` đang có trạng thái `ACTIVE`.
- [ ] **No Hardcode Price:** Lấy chuẩn `price` và `duration` từ Database, tuyệt đối không lấy từ request body.
- [ ] **BR008 Check:** Kiểm tra `[start_time, end_time)` nằm trọn vẹn trong ca làm việc của Barber.
- [ ] **BR004 Check:** Kiểm tra `start_time` phải lớn hơn thời gian hiện tại ít nhất 30 phút.
- [ ] **Locking & Transaction:** Sử dụng `BEGIN TRANSACTION` kèm `SELECT ... FOR UPDATE` khi đọc lịch cũ.
- [ ] **BR006 Overlap Check:** Viết chính xác logic kiểm tra giao cắt thời gian `(new_start < old_end) && (new_end > old_start)`.
- [ ] **Rollback Handling:** Đảm bảo `ROLLBACK` lập tức được gọi khi có lỗi phát sinh hoặc trùng lịch, không để leak connection.
- [ ] **Snapshot Insert:** Insert đầy đủ dữ liệu vào bảng trung gian `booking_services` kèm giá tiền và thời lượng.
- [ ] **Audit Log:** Ghi log vào `booking_status_logs` với action `CREATE_BOOKING`.
- [ ] **BR009 Deposit Logic:** Tính đúng tiền cọc (30% nếu đơn >= 200k hoặc khách có tiền sử No-show).
- [ ] **BR010 Timeout Cronjob:** Cấu hình cronjob/delay task tự động hủy đơn `WAITING_PAYMENT` sau 10 phút nếu chưa thanh toán.
- [ ] **Async Notifications:** Gửi thông báo Email/SMS/WebSocket trong block bất đồng bộ (sau khi đã Commit DB).

### 16.2. Frontend Developer Checklist
- [ ] **TypeScript Only:** Định nghĩa toàn bộ interface/type cho Booking trong `src/types/booking.type.ts`.
- [ ] **Service Layer:** Viết hàm gọi API trong `src/services/booking.service.ts`, không gọi axios trực tiếp trong component.
- [ ] **React Query Hooks:** Đóng gói toàn bộ `useQuery` và `useMutation` vào `src/hooks/useBooking.ts` theo đúng mẫu chuẩn.
- [ ] **Dependent Query:** Hook `useAvailableSlots` chỉ `enabled` khi đã chọn đủ Barber, Ngày và Duration > 0.
- [ ] **Reactivity Reset:** Khi thay đổi Barber hoặc Ngày hoặc Dịch vụ -> **Bắt buộc reset `selectedSlot = null`**.
- [ ] **Derived State:** Sử dụng `useMemo` để tự tính `totalPrice` và `totalDuration`, không lưu trong `useState`.
- [ ] **React Hook Form:** Sử dụng `useForm` để quản lý form và hiển thị lỗi validation (độ dài note, file ảnh...) ngay trên giao diện.
- [ ] **Tailwind CSS:** Style 100% bằng class Tailwind CSS, đảm bảo giao diện đẹp, responsive trên Mobile/Desktop.
- [ ] **Disable Submit:** Khóa nút "Xác nhận Đặt lịch" khi form chưa hợp lệ hoặc đang `isSubmitting`.
- [ ] **Error 409 Handling:** Khi bắt được lỗi `409 Conflict`, hiển thị thông báo rõ ràng và tự động `invalidateQueries(["availableSlots"])` để tải lại slot mới cho khách.
- [ ] **Cache Invalidation:** Khi đặt lịch thành công, gọi `invalidateQueries` cho danh sách slot trống và lịch sử đặt lịch của khách.
- [ ] **Payment Redirect:** Xử lý chuyển hướng mượt mà sang trang thanh toán VNPay/MoMo và xử lý trang Return kết quả.

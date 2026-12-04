# 📂 Chi Tiết Cấu Trúc Dự Án (Project Structure & Architecture)

**Dự án:** Vintage Fade Barber (`vintage-fade-barber`)  
**Phiên bản tài liệu:** 2.0 (Cập nhật chuẩn theo thực tế source code hiện tại)  
**Mục tiêu:** Giúp lập trình viên mới, thành viên nhóm hoặc bất kỳ ai tiếp cận source code có thể nắm bắt ngay kiến trúc tổng thể, định vị chính xác vị trí của từng file/module, hiểu rõ chức năng và vai trò của từng thư mục trên cả Frontend lẫn Backend.

---

## 🌐 1. Kiến Trúc Tổng Quan & Công Nghệ (Tech Stack)

Dự án được xây dựng theo mô hình **Client - Server (RESTful API)** tách biệt hoàn toàn giữa Frontend và Backend:

```mermaid
graph LR
    subgraph Client [Frontend - Single Page Application]
        React[React 18 + Vite]
        TS[TypeScript]
        Tailwind[Tailwind CSS]
        RQ[TanStack Query + React Hook Form]
    end

    subgraph Server [Backend - RESTful API Server]
        Node[Node.js + Express.js]
        Seq[Sequelize ORM]
        JWT[JWT Authentication]
    end

    subgraph DB [Database Engine]
        Postgres[(PostgreSQL / MySQL)]
    end

    React <-->|HTTP / REST API + Bearer Token| Node
    Node <-->|SQL Queries| Seq
    Seq <-->|TCP/IP| Postgres
```

- **Backend:** Node.js, Express.js, Sequelize ORM, kiến trúc **Domain/Module-Driven Design (MDD)**.
- **Frontend:** React 18, Vite, TypeScript (`.ts`, `.tsx`), Tailwind CSS 100%, TanStack Query (quản lý server state), React Hook Form + Context API (quản lý client & form state).

---

## 🏗️ 2. Cấu Trúc Thư Mục Gốc (Root Workspace Directory)

Tại thư mục gốc (`d:\datn\vintage-fade-barber\`), dự án được tổ chức như sau:

| Thư mục / File | Phân loại | Chức năng & Ý nghĩa nghiệp vụ |
| :--- | :--- | :--- |
| **`backend/`** | Thư mục | Chứa toàn bộ mã nguồn máy chủ (Server), API endpoints, nghiệp vụ xử lý, kết nối database và các models/migrations. |
| **`frontend/`** | Thư mục | Chứa toàn bộ mã nguồn giao diện người dùng (Client Web Application) dành cho Khách hàng, Thợ cắt tóc, Lễ tân và Quản lý Admin. |
| **`docs/`** | Thư mục | Chứa các tài liệu hướng dẫn kỹ thuật, đặc tả nghiệp vụ (như `huong_dan_code.md`, `booking-business-logic.md`, `project_structure.md`). |
| **`docker-compose.yml`** | Cấu hình | File Docker Compose giúp khởi tạo nhanh các container hạ tầng cục bộ (như Database MySQL/PostgreSQL, Redis...) chỉ bằng 1 câu lệnh. |
| **`.gitignore`** | Cấu hình | Khai báo các file và thư mục nhạy cảm hoặc tự sinh không được phép đẩy lên Git (`node_modules/`, `.env`, `dist/`). |

---

## ⚙️ 3. Chi Tiết Kiến Trúc Backend (`backend/`)

Backend tuân thủ kiến trúc **Module hóa theo Domain (Feature Modules)** thay vì chia phẳng controller/service truyền thống. Cách tiếp cận này giúp khi cần mở rộng hoặc sửa đổi một tính năng (VD: Booking hay Hairstyle), toàn bộ logic nằm tập trung tại một nơi.

```text
backend/
├── config/              # Cấu hình tĩnh (Database kết nối Sequelize)
├── migrations/          # Quản lý lịch sử thay đổi cấu trúc bảng (Schema Versioning)
├── models/              # Khai báo 21 models đại diện cho các bảng trong Database
├── seeders/             # Scripts tạo dữ liệu mẫu (Admin default, dịch vụ mẫu, thợ mẫu...)
├── src/                 # Mã nguồn runtime chính của Server
│   ├── config/          # Khởi tạo kết nối DB runtime
│   ├── lib/             # Các tiện ích lõi (AsyncHandler, Constants hệ thống)
│   ├── middlewares/     # Bộ lọc request trung gian (Auth Guard, Request Validation)
│   ├── modules/         # Các module nghiệp vụ chính (14 domain modules)
│   ├── routes/          # Bộ gộp và điều phối API Routes chính (index.js)
│   └── app.js           # Điểm khởi chạy của ứng dụng Express
├── .env                 # File biến môi trường bảo mật (Không commit)
├── .sequelizerc         # Cấu hình đường dẫn cho công cụ Sequelize CLI
└── package.json         # Danh sách thư viện Node.js và scripts chạy server
```

### 3.1. Các thư mục cốt lõi bên ngoài (`config/`, `migrations/`, `models/`, `seeders/`)
- **`config/`**: Chứa file cấu hình tĩnh (`config.json` hoặc `.js`) quy định thông số kết nối Database (Host, Port, Username, Password, Dialect) cho các môi trường `development`, `test`, `production`.
- **`migrations/`**: Chứa các script lịch sử của Sequelize CLI (`XXXXX-create-users.js`, `XXXXX-create-bookings.js`...). Khi chạy `npx sequelize-cli db:migrate`, hệ thống sẽ tự động tạo bảng hoặc sửa đổi cột mà không làm mất dữ liệu hiện có.
- **`models/`**: Nơi khai báo cấu trúc thuộc tính (Attributes) và các mối quan hệ (Associations: `hasMany`, `belongsTo`, `belongsToMany`) giữa các bảng. Hiện tại dự án có **21 models cốt lõi**:
  - *Nhóm Tài khoản & Nhân sự:* `user.model.js`, `barber.model.js`, `employee.model.js`, `barberSchedule.model.js`.
  - *Nhóm Dịch vụ & Mẫu tóc:* `service.model.js`, `serviceCategory.model.js`, `hairstyle.model.js`, `hairstyleImage.model.js`, `hairstyleFavorite.model.js`, `faceAnalysis.model.js`.
  - *Nhóm Đặt lịch & Phản hồi:* `booking.model.js`, `bookingService.model.js` (bảng trung gian lưu snapshot giá), `bookingStatusLog.model.js`, `review.model.js`, `serviceReview.model.js`.
  - *Nhóm Tài chính & Khuyến mãi:* `invoice.model.js`, `invoiceDetail.model.js`, `payment.model.js`, `voucher.model.js`.
  - *Nhóm Thông báo:* `notification.model.js`.
  - **`index.js`**: File quan trọng nhất trong thư mục, có nhiệm vụ tự động quét, khởi tạo tất cả models và thiết lập khóa ngoại liên kết giữa chúng.
- **`seeders/`**: Chứa các script tạo dữ liệu ban đầu (`db:seed`). Rất hữu ích cho thành viên mới pull code về chạy seed là có sẵn tài khoản Admin (`admin@barber.com`), danh sách Barber và Dịch vụ để test ngay.

### 3.2. Mã nguồn Runtime (`backend/src/`)
- **`app.js`**: Điểm khởi tạo server Express. Nơi cấu hình CORS, Body Parser JSON, kết nối Database, đăng ký các middlewares toàn cục và gắn router chính `/api/v1` (hoặc `/api`).
- **`src/config/database.js`**: Module khởi tạo đối tượng `Sequelize` runtime từ các biến trong `.env`.
- **`src/lib/`**: Chứa các thư viện lõi của server:
  - `asyncHandler.js`: Hàm wrapper tự động bọc các async controller, giúp bắt lỗi (`try/catch`) và chuyển tiếp đến middleware xử lý lỗi mà không cần viết lặp đi lặp lại `try/catch`.
  - `constants.js`: Chứa các định nghĩa hằng số hệ thống chuẩn `UPPER_SNAKE_CASE` (VD: `USER_ROLES = { ADMIN: 'ADMIN', CUSTOMER: 'CUSTOMER', BARBER: 'BARBER', RECEPTIONIST: 'RECEPTIONIST' }`, `BOOKING_STATUS = { PENDING: 'PENDING', CONFIRMED: 'CONFIRMED' ...}`).
- **`src/middlewares/`**: Cánh cửa bảo vệ API:
  - `auth.middleware.js`: Kiểm tra tính hợp lệ của JWT Token trong header `Authorization: Bearer <token>`, giải mã lấy thông tin user gắn vào `req.user`, và kiểm tra phân quyền (RBAC - Role Based Access Control).
  - `validate.js`: Middleware nhận vào schema kiểm tra (Zod/Joi) để validate request body/query/params trước khi cho phép đi tiếp vào controller.
- **`src/modules/`**: **Trái tim nghiệp vụ của Backend.** Mỗi subdirectory trong `modules/` đại diện cho một nghiệp vụ riêng biệt. Mỗi module thường chứa: file `.route.js` (khai báo endpoint), `.controller.js` (nhận request/trả response), `.service.js` (chứa 100% logic nghiệp vụ nặng, gọi model DB), và `.validation.js` (rules kiểm tra payload):
  - `auth/`: Đăng ký, đăng nhập, đổi mật khẩu, refresh token.
  - `barber/`: Quản lý thông tin thợ, ca làm việc, lịch rảnh (`available-slots`).
  - `employee/`: Quản lý nhân viên nội bộ của salon.
  - `service/` & `service-category/`: Quản lý danh mục và chi tiết dịch vụ (giá, thời lượng, hình ảnh).
  - `hairstyle/`, `hairstyle-image/`, `hairstyle-favorite/`: Quản lý bộ sưu tập kiểu tóc, ảnh mẫu và danh sách mẫu tóc yêu thích của khách hàng.
  - `review/`: Xử lý đánh giá, bình luận và tính điểm trung bình (rating) cho thợ/dịch vụ.
  - `invoice/` & `payment/`: Xử lý tạo hóa đơn, giao dịch thanh toán tiền cọc và tích hợp cổng thanh toán VNPay/MoMo.
  - `notification/`: Tạo và quản lý thông báo cho các đối tượng trong salon.
  - `user/`: Quản lý hồ sơ cá nhân và danh sách khách hàng.
  - `voucher/`: Xử lý áp dụng mã giảm giá.
- **`src/routes/index.js`**: File gom cụm (`Router.use()`) tất cả các router từ các module (`/auth`, `/services`, `/hairstyles`, `/reviews`...) thành một cây route duy nhất để nạp vào `app.js`.

---

## 🎨 4. Chi Tiết Kiến Trúc Frontend (`frontend/`)

Frontend được xây dựng bằng **React 18 + TypeScript + Vite + Tailwind CSS**, tuân thủ nghiêm ngặt nguyên tắc **phân tách trách nhiệm (Separation of Concerns)**: UI Component chỉ lo hiển thị, Custom Hook lo side-effect/cache, Service lo gọi API, và Type lo định nghĩa hợp đồng dữ liệu.

```text
frontend/
├── public/              # Tài nguyên tĩnh nguyên bản (favicon.ico)
├── mock/                # Dữ liệu giả lập dùng khi prototyping/test UI độc lập
├── src/                 # Mã nguồn React Application
│   ├── api/             # Cấu hình Axios HTTP Client toàn cục (interceptors)
│   ├── assets/          # Hình ảnh, icons, styles import qua module
│   ├── components/      # UI Components dùng chung (Protected, ServiceForm, widgets...)
│   ├── contexts/        # React Contexts toàn cục (AuthContext, BookingContext)
│   ├── hooks/           # Custom Hooks (TanStack Query mutations/queries)
│   ├── layouts/         # Khung giao diện theo Role (Customer, Admin, Barber...)
│   ├── lib/             # Utilities (Constants, Formatting helpers, Service limits)
│   ├── pages/           # Các trang giao diện hoàn chỉnh (Admin, Customer, Barber...)
│   ├── routes/          # Cấu hình URL Routing (AppRoutes, AdminRoutes, CustomerRoutes)
│   ├── services/        # Layer chuyên gọi API xuống Backend theo Domain
│   ├── types/           # Định nghĩa TypeScript Interfaces/Types 100%
│   ├── App.tsx          # Root Component kết nối Providers
│   ├── main.tsx         # Entrypoint mount React vào DOM
│   └── index.css / App.css # Styles gốc và các tiện ích Tailwind
├── vite.config.ts       # Cấu hình Vite bundler (Port, Alias, Plugins)
├── tsconfig.*.json      # Cấu hình trình biên dịch TypeScript cho App & Node tooling
└── eslint.config.js     # Cấu hình linter kiểm soát chất lượng code
```

### 4.1. Tầng Giao Tiếp Network & API (`src/api/` & `src/services/`)
- **`src/api/axiosClient.ts`**: Cấu hình instance gốc của Axios. Thiết lập `baseURL` trỏ tới Backend, cài đặt **Request Interceptor** để tự động đính kèm `Authorization: Bearer <token>` từ localStorage vào mỗi request. Đồng thời có **Response Interceptor** để tự động bắt lỗi 401 (hết hạn token) chuyển hướng về trang Login hoặc xử lý thông báo lỗi chung.
- **`src/services/`**: Chứa các file (`*.service.ts`) chuyên đóng gói các lời gọi HTTP qua `axiosClient`. Tuyệt đối không gọi `axios` trực tiếp bên trong UI Component:
  - `auth.service.ts`: Gọi `/auth/login`, `/auth/register`...
  - `booking.service.ts`: Gọi `/bookings`, `/bookings/available-slots`...
  - `barber.service.ts`, `service.service.ts`, `user.service.ts`, `voucher.service.ts`, `revenue.service.ts`...

### 4.2. Tầng Quản Lý State & Custom Hooks (`src/hooks/` & `src/contexts/`)
- **`src/hooks/`**: Nơi đóng gói toàn bộ logic gọi API bằng **TanStack Query (React Query)** thành các Custom Hook tái sử dụng (`useQuery` để lấy dữ liệu, `useMutation` để tạo/sửa/xóa). Đồng thời tự động quản lý cache và invalidation:
  - `useAuth.ts`: Hook quản lý login, logout, kiểm tra quyền.
  - `useBookings.ts`, `useBookingQueries.ts`, `useBookingNavigation.ts`: Bộ hook mạnh mẽ xử lý toàn bộ luồng lấy danh sách đặt lịch, slot trống, và điều hướng bước booking.
  - `useBarbers.ts`, `useBarberSchedules.ts`, `useService.ts`, `useServiceCategory.ts`, `useUsers.ts`, `useVouchers.ts`, `useRevenue.ts`...
- **`src/contexts/`**: Quản lý Global State phức tạp mà không cần prop-drilling:
  - `AuthContext.tsx`: Lưu trữ thông tin user hiện tại (`currentUser`), token, trạng thái `isAuthenticated` và cung cấp cho toàn ứng dụng.
  - `BookingContext.tsx` & `BookingContext.context.ts`: Quản lý state nhiều bước (Multi-step form wizard) của luồng đặt lịch cắt tóc (dịch vụ đã chọn, thợ đã chọn, ngày giờ đã chọn, tổng tiền...) giữa các màn hình khác nhau trước khi submit.

### 4.3. Tầng Bố Cục & Giao Diện (`src/layouts/`, `src/pages/`, `src/components/`)
- **`src/layouts/`**: Chứa các khung bố cục chung bao bọc các trang:
  - `CustomerLayout.tsx`: Khung trang chủ khách hàng (Có Navbar, Header, Footer đẹp mắt).
  - `AdminLayout.tsx`: Khung quản trị viên (Sidebar bên trái với các menu quản lý, Topbar có thông báo).
  - `BarberLayout.tsx`: Khung riêng cho thợ cắt tóc theo dõi lịch làm việc ca nhân.
  - `ReceptionistLayout.tsx`: Khung dành cho lễ tân tại quầy đón khách và điều phối.
  - `UserLayout.tsx`: Khung profile cá nhân của người dùng.
- **`src/pages/`**: Chứa các màn hình hoàn chỉnh, được chia nhỏ thành các thư mục con tương ứng với từng đối tượng sử dụng (Actor):
  - **`customer/`**: Trang Khách hàng (`HomePage.tsx`, `ServicesPage.tsx`, `AboutPage.tsx`, `BookingPage.tsx`, `BookingSuccessPage.tsx`, `HistoryPage.tsx`, `ProfilePage.tsx`, `PostDetailPage.tsx`, `LoginPage.tsx`, `RegisterPage.tsx`, `MockPaymentPage.tsx`, `PaymentResultPage.tsx`).
  - **`admin/`**: Trang Quản trị (`dashboard/` xem thống kê, `service/` thêm/sửa dịch vụ, `bookings/` quản lý toàn bộ lịch đặt, `employees/` quản lý thợ và nhân sự, `users/` quản lý khách hàng, `revenue/` báo cáo doanh thu, `AdminLoginPage.tsx`).
  - **`barber/`**: Trang Thợ cắt tóc (`BarberDashboardPage.tsx` xem danh sách khách được gán hôm nay, chuyển trạng thái đang cắt/hoàn thành).
  - **`receptionist/`**: Trang Lễ tân (`ReceptionistDashboardPage.tsx` theo dõi lịch toàn salon, hỗ trợ tạo đơn walk-in, check-in khách đến).
- **`src/components/`**: Các thành phần UI tái sử dụng:
  - `Protected.tsx`: Component bảo vệ route, kiểm tra token và `role` của user trước khi cho truy cập vào trang Admin/Barber/Customer.
  - `ServiceForm.tsx`: Form thêm/sửa dịch vụ dùng chung cho Admin.
  - `customer/` & `home/`: Các UI widget dành cho trang khách hàng (Card dịch vụ, Banner quảng cáo, Form chọn thợ...).

### 4.4. Tầng Định Tuyến & Tiện Ích (`src/routes/`, `src/lib/`, `src/types/`)
- **`src/routes/`**: Cấu hình điều hướng bằng `react-router-dom`:
  - `index.tsx`: File chính tổng hợp toàn bộ cấu trúc Route (`<Route path="/" element={<CustomerLayout />}>...`).
  - `admin.routes.tsx`, `customer.routes.tsx`: Các mảng config route được tách riêng giúp `index.tsx` ngắn gọn, gọn gàng theo chuẩn quy tắc của dự án.
- **`src/lib/`**: Chứa các tiện ích, hàm helper dùng chung cho toàn bộ Frontend:
  - `constants.ts`: Các hằng số UI, trạng thái đơn, màu sắc badge.
  - `helper.ts`: Hàm định dạng tiền tệ VNĐ (`formatCurrency`), định dạng ngày giờ (`formatDate`), parse error từ API.
  - `serviceLimits.ts`: Các quy định/giới hạn logic khi chọn dịch vụ (VD: tối đa bao nhiêu dịch vụ trong 1 đơn).
- **`src/types/`**: Nơi lưu trữ **100% định nghĩa TypeScript (`.ts`)**:
  - `auth.ts`, `user.ts`, `barber.ts`, `service.ts`, `booking.ts`, `booking.type.ts`, `payment.ts`, `voucher.ts`...

---

## 🔄 5. Quy Ước & Luồng Dữ Liệu (Data Flow Architecture)

Để code sạch và không bị xung đột, toàn bộ dự án hoạt động theo luồng dữ liệu một chiều nghiêm ngặt:

### 5.1. Luồng Xử Lý Phía Backend (Server-Side Flow)
1. **Client Request** gửi HTTP Request lên Endpoint.
2. **`routes/`** nhận request và điều hướng tới đúng Module tương ứng.
3. **`middlewares/`** (`auth.middleware.js`, `validate.js`) verify JWT, phân quyền RBAC và kiểm tra tính hợp lệ của JSON body. Nếu lỗi -> trả về 401/403/400 ngay.
4. **`controller.js`** nhận request đã sạch, gọi hàm trong `service.js`.
5. **`service.js`** thực thi business logic (VD: kiểm tra xung đột lịch, tính giá tiền, mở Transaction). Gọi các `models/` của Sequelize.
6. **`models/`** thực thi câu lệnh SQL xuống Database PostgreSQL/MySQL và trả kết quả về Service -> Controller -> Trả JSON Response cho Client.

### 5.2. Luồng Xử Lý Phía Frontend (Client-Side Flow)
1. **`pages/` hoặc `components/`** cần lấy hoặc gửi dữ liệu -> Gọi custom hook trong **`hooks/`** (VD: `const { data } = useServices()`).
2. **`hooks/`** (TanStack Query) kiểm tra Cache trong bộ nhớ. Nếu chưa có hoặc đã stale -> Gọi hàm trong **`services/`** (VD: `getServicesApi()`).
3. **`services/`** gọi thông qua **`api/axiosClient.ts`**.
4. **`axiosClient.ts`** tự động đính kèm Token, gửi request lên Backend và nhận JSON trả về.
5. **TanStack Query** cập nhật Cache, kích hoạt re-render UI Component để hiển thị dữ liệu mới cho người dùng.

---

## 🔍 6. Bảng Tra Cứu Nhanh Cho Lập Trình Viên (Developer Quick Guide)

| Khi bạn muốn tìm / muốn làm... | Hãy vào ngay thư mục / file này |
| :--- | :--- |
| Thêm một API Endpoint mới cho tính năng X | `backend/src/modules/X/X.route.js` và `backend/src/routes/index.js` |
| Sửa logic kiểm tra hoặc nghiệp vụ của Backend | `backend/src/modules/<domain>/<domain>.service.js` |
| Thêm bảng mới hoặc sửa cột trong Database | `backend/migrations/` (Tạo migration mới) và `backend/models/<table_name>.model.js` |
| Thêm dữ liệu mẫu ban đầu để test (Barber, Service) | `backend/seeders/` |
| Sửa cấu hình Base URL hoặc xử lý lỗi Token FE | `frontend/src/api/axiosClient.ts` |
| Khai báo kiểu dữ liệu mới cho TypeScript | `frontend/src/types/<domain>.ts` hoặc `<domain>.type.ts` |
| Viết hàm gọi API mới từ Frontend xuống Backend | `frontend/src/services/<domain>.service.ts` |
| Viết Custom Hook mới để fetch/mutate dữ liệu bằng React Query | `frontend/src/hooks/use<Domain>.ts` |
| Sửa giao diện trang Đặt lịch của Khách hàng | `frontend/src/pages/customer/BookingPage.tsx` |
| Sửa giao diện trang Quản lý Đơn đặt lịch của Admin | `frontend/src/pages/admin/bookings/` |
| Sửa giao diện hoặc thêm đường dẫn mới vào Layout | `frontend/src/routes/index.tsx` và `frontend/src/layouts/` |
| Sửa các hàm tiện ích như format ngày tháng, format tiền VNĐ | `frontend/src/lib/helper.ts` |
| Sửa logic quản lý trạng thái khi đang chọn bước Đặt lịch | `frontend/src/contexts/BookingContext.tsx` |

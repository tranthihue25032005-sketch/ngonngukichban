# 💻 Hướng dẫn quy trình code (Coding Guide)

Tài liệu này hướng dẫn thứ tự các bước cần làm (luồng suy nghĩ) khi bạn được giao tạo thêm một tính năng mới cho dự án. Giả sử bạn cần làm tính năng **"Quản lý Đánh giá (Review)"**, dưới đây là quy trình chuẩn cần đi qua ở cả Backend và Frontend.

---

## ⚙️ 1. Hướng dẫn code Backend (Tạo mới một API)

Ở Backend (Node.js/Express), code được tổ chức theo kiến trúc `modules`. Luồng dữ liệu chuẩn đi theo thứ tự: **Database ➡️ Model ➡️ Route ➡️ Controller ➡️ Service**.

**Các bước tạo tính năng mới (Ví dụ: `Review`):**

### 1. Khởi tạo Database Table & Model (`backend/migrations/` và `backend/models/`)
- Mở terminal, di chuyển vào thư mục backend (`cd backend`) và chạy lệnh Sequelize CLI để tự động sinh file migration:
  ```bash
  npx sequelize-cli migration:generate --name create-table-reviews
  ```
> [!IMPORTANT]
> Khi file migration được sinh ra, cần đổi đuôi file thành `.cjs` để hoạt động tốt với cấu hình Type Module (`ESM`) của dự án. Sau đó vào file migration viết code định nghĩa các cột cho bảng.
- Chạy lệnh `npx sequelize-cli db:migrate` để cập nhật bảng mới vào database thật.
- **Đối với Model**: Tự tạo file bằng tay trong `backend/models/` (ví dụ `review.model.js`), code khai báo Schema và các mối quan hệ (VD: `Review.belongsTo(User)`).

### 2. Tạo cấu trúc thư mục Module (`backend/src/modules/`)
- Trong `backend/src/modules/`, tạo một thư mục mới mang tên tính năng: `review/`.
- Tạo sẵn 4 file bên trong: `review.route.js`, `review.controller.js`, `review.service.js` và `review.validate.js` (dùng để kiểm tra dữ liệu đầu vào).

### 3. Viết xử lý logic tại Service (`review.service.js`)
- Đây là nơi chứa `Business Logic` và truy xuất cơ sở dữ liệu đối với các luồng chức năng phức tạp, dài dòng.
- Ví dụ: Viết hàm `createNewReview(data)` gọi `Review.create(data)`.

> [!NOTE]
> Với những luồng chức năng ngắn, đơn giản, bạn có thể xử lý logic trực tiếp ngay trong `Controller` để tránh chia quá nhiều file rườm rà.

### 4. Viết xử lý tiếp nhận tại Controller (`review.controller.js`)
- Nơi đây đóng vai trò như "người lễ tân", chuyên nhận Request (`req.body`, `req.query`, `req.params`) từ client gửi lên.
- Gọi xuống `Service` đã viết ở bước 3 (nếu tính năng phức tạp), hoặc tự gọi DB (nếu tính năng ngắn).
- Đóng gói kết quả và trả về Response (`res.status(200).json(...)`).

### 5. Khai báo API endpoint tại Route (`review.route.js`)
- Tạo các đường dẫn cho tính năng.
- Ví dụ: `router.post('/', reviewController.createNewReview)`.
- Kẹp thêm các `Middlewares` cần thiết (như xác thực JWT Token `auth.middleware.js` hoặc `validate.js`).

### 6. Kích hoạt Route ở file tổng (`backend/src/routes/index.js`)
- Import router vừa tạo vào file gom route chính của ứng dụng: `router.use('/reviews', reviewRouter);`.

> [!TIP]
> **Hoàn thành Backend!** Bây giờ bạn có thể mở Postman để test thử API mới vừa tạo.

---

## 🎨 2. Hướng dẫn code Frontend (Tạo giao diện & Tương tác API)

Dự án Frontend được xây dựng trên stack chuẩn: **React + TypeScript + Tailwind CSS + TanStack Query (React Query) + React Hook Form**.

> [!IMPORTANT]
> **Quy tắc bắt buộc về Tech Stack:**
> - Tuyệt đối code bằng **TypeScript** (`.ts`, `.tsx`), không code JavaScript thuần (`.js`, `.jsx`). Nếu có code JS cũ, hãy convert sang chuẩn TS/React.
> - Sử dụng 100% **Tailwind CSS** để style giao diện, không viết CSS thuần hay inline style. Nếu có CSS thuần, hãy convert qua class của Tailwind CSS.

Luồng công việc chuẩn khi xây dựng giao diện hiển thị hoặc tính năng mới:  
**Types ➡️ Services ➡️ Hooks (TanStack Query) ➡️ UI Components/Pages (React Hook Form + Tailwind CSS) ➡️ Router**.

### 1. Định nghĩa kiểu dữ liệu (`frontend/src/types/`)
- **Mọi kiểu dữ liệu liên quan đến interface/type phải được viết hết vào trong thư mục `types/`**.
- Ví dụ: Tạo file `review.type.ts` để định nghĩa interface cho payload gửi đi và dữ liệu trả về từ Backend.

### 2. Khai báo hàm gọi API (`frontend/src/services/`)
- **Thư mục service chỉ chuyên làm nhiệm vụ xử lý gọi API** xuống Backend thông qua Axios instance (`axiosClient`).
- Ví dụ (`review.service.ts`):
  ```typescript
  import axiosClient from "../api/axiosClient";
  import type { IReview, IReviewPayload } from "../types/review.type";

  export const getReviews = () => axiosClient.get<IReview[]>("/reviews");
  export const createReview = (data: IReviewPayload) => axiosClient.post("/reviews", data);
  ```

### 3. Xử lý logic gọi API bằng Custom Hook (`frontend/src/hooks/`)
- **Sử dụng TanStack Query (React Query)**: Các thao tác fetch dữ liệu (`useQuery`) hoặc thêm/sửa/xóa (`useMutation`) đều phải viết thành Custom Hook trong thư mục `hooks/`.
- **Luôn xử lý trọn gói `onSuccess`, `onError`, hiển thị thông báo (`message`) và chuyển trang (`useNavigate`) ngay bên trong Hook** (theo chuẩn mẫu của `useAuth.ts`). Việc này giúp các hàm `onSubmit` hay `handleSubmit` ngoài component UI cực kỳ ngắn gọn, sạch sẽ!

  ```typescript
  // Ví dụ chuẩn trong file hooks/useReviews.ts (Follow theo mẫu useAuth.ts)
  import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
  import { App } from "antd";
  import { useNavigate } from "react-router-dom";
  import { createReview, getReviews } from "../services/review.service";
  import type { IReviewPayload } from "../types/review.type";

  // Hook lấy danh sách
  export const useReviews = () => {
      return useQuery({
          queryKey: ["reviews"],
          queryFn: getReviews,
      });
  };

  // Hook tạo mới (tích hợp sẵn thông báo & điều hướng)
  export const useCreateReview = () => {
      const queryClient = useQueryClient();
      const navigate = useNavigate();
      const { message } = App.useApp();

      return useMutation({
          mutationFn: (payload: IReviewPayload) => createReview(payload),

          onSuccess: () => {
              // 1. Làm mới lại cache danh sách
              queryClient.invalidateQueries({ queryKey: ["reviews"] });
              // 2. Hiển thị thông báo thành công
              message.success("Thêm đánh giá thành công!");
              // 3. Tự động chuyển trang
              navigate("/admin/reviews");
          },

          onError: (error: any) => {
              // Hiển thị lỗi ngay tại hook
              message.error(error?.message || "Có lỗi xảy ra, vui lòng thử lại!");
          },
      });
  };
  ```

- **Lưu ý quan trọng cho Hook:**
  - Thư mục hook **không chứa phần validate dữ liệu form**.
  - Đối với các luồng liên quan mật thiết như **login** và **register**, có thể gộp chung vào 1 hook (`useAuth.ts`) để tránh chia nhỏ quá nhiều file.
  - Khi dùng trong UI Component, hàm `onSubmit` chỉ cần gọi `mutate(data)` mà không cần quan tâm đến `try/catch` hay `navigate`:
    ```tsx
    // Trong component UI chỉ cần cực ngắn gọn thế này:
    const { mutate: createReview, isPending } = useCreateReview();
    const onSubmit = (data: IReviewPayload) => createReview(data);
    ```

### 4. Tạo Giao diện (Pages & Components), Validate Form & Các Thư Viện Sử Dụng
- **Xây dựng UI bằng Tailwind CSS**: Dùng tiện ích class (`className="..."`) để dựng giao diện hiện đại, responsive. Giữ class gọn gàng, nếu một khối UI bị lặp lại nhiều lần, hãy tách thành Component riêng trong `components/`.
- **Chi tiết validate dữ liệu Form:**
  - **Sử dụng `React Hook Form` (`useForm`):**  
    Dành cho các form khách hàng hoặc form nhập liệu chuẩn. Sử dụng hook `useForm<FormType>()`, kết hợp `register` và `formState: { errors }` để **hiển thị thông báo lỗi trực tiếp ngay bên dưới ô input**:
    ```tsx
    // Ví dụ ngắn gọn useForm
    const { register, handleSubmit, formState: { errors } } = useForm<IReviewPayload>();
    // Trong JSX:
    // <input {...register('comment', { required: 'Không được bỏ trống' })} />
    // {errors.comment && <span className="text-red-500 text-sm">{errors.comment.message}</span>}
    ```
  - **Sử dụng `Ant Design (AntD)` (`rules`):**  
    Dành cho các bảng/form quản trị (Admin / Lễ tân / Barber) có dùng component của Ant Design. Thực hiện validate trực tiếp qua thuộc tính `rules` của `<Form.Item>`:
    ```tsx
    // <Form.Item name="rating" label="Điểm số" rules={[{ required: true, message: 'Vui lòng chọn điểm đánh giá!' }]}>
    ```
- **Điều hướng trang (`react-router-dom`):**
  - Trong các component thông thường hoặc Custom Hook, sử dụng `useNavigate()` để chuyển hướng trang.
  - Sử dụng `useParams()` để lấy ID từ đường dẫn URL (ví dụ: `const { id } = useParams();`).
  - Sử dụng `useLocation()` để lấy trạng thái hoặc query string hiện tại.
- **Quản lý Trạng thái & Hằng số (`src/lib/constants.ts`)**:
  - **Mọi trạng thái trong booking hoặc bất kỳ trạng thái nào khác (status, role, action type...) đều bắt buộc phải được khai báo tập trung tại file `src/lib/constants.ts` (Frontend) hoặc `src/lib/constants.js` (Backend)**.
  - Tuyệt đối không hard-code các chuỗi trạng thái (`"PENDING"`, `"ADMIN"`...) rải rác trong code UI hay logic.
- **Sử dụng `contexts/`**: Chỉ viết code vào đây khi thực sự cần quản lý global state (như `AuthContext`, `BookingContext`). Code trong context cần **đơn giản, dễ đọc, dễ bảo trì (maintain)**.

### 5. Gắn đường dẫn để hiển thị trang (`frontend/src/routes/`)
- Cấu trúc khai báo route bắt buộc phải **follow chuẩn theo cấu trúc route của phần Admin (`admin.routes.tsx`)**:
  - File chính `src/routes/index.tsx` là nơi tập trung khai báo cấu trúc Layout tổng (`Routes`, `Route`).
  - Các cụm route (Admin, Customer...) phải tạo thành các **file riêng biệt** trong `src/routes/` (ví dụ: `admin.routes.tsx`, `customer.routes.tsx`) và **khai báo dưới dạng mảng các object** (`[{ path: "...", element: <...> }]`).
  - Trong file `src/routes/index.tsx`, import các mảng route này và sử dụng `.map()` để render ra `<Route />`.
  ```typescript
  // Ví dụ trong admin.routes.tsx
  export const adminRoutes = [
    { path: "reviews", element: <ReviewListPage /> },
  ];
  ```

### 6. Chạy thử và gỡ lỗi (Test)
- Mở trình duyệt truy cập trang mới, kiểm tra DevTools (Network & Console) và TanStack Query Devtools để đảm bảo cache và dữ liệu hoạt động chính xác.

> [!TIP]
> **Tóm lại:** Toàn bộ code dự án Frontend follow theo code mẫu chuẩn của phần service và hooks (như trong `useAuth.ts`, `useService.ts`, `service.service.ts` và `service.type.ts`).

---

## 💡 Tóm tắt nguyên tắc "Xương sống" (Best Practices)

- **🧹 Clean Code & Refactor triệt để ngay từ đầu**:
  - **Code đến đâu clean đến đó** theo đúng cấu trúc thư mục ban đầu (`project_structure.md`).
  - **Không viết code thừa, quá chức năng**: Chỉ tập trung giải quyết đúng nghiệp vụ được yêu cầu, tránh viết các đoạn logic "thừa/dự phòng" (over-engineering) làm rối codebase.
  - **Code đơn giản, dễ hiểu, dễ maintain**: Viết code mạch lạc. Thực hiện refactor ngay khi bắt đầu làm (hoặc ngay trong quá trình viết code) để giữ codebase luôn sạch sẽ.
- **💬 Quy tắc viết Comment ngắn gọn (`//`)**:
  - Comment phải **ngắn gọn từ 1 - 2 dòng**, bắt đầu bằng dấu `//` (tránh viết khối block comment dài dòng không cần thiết).
  - Comment dùng để giải thích *lý do vì sao* hoặc *nghiệp vụ phức tạp* của đoạn code bên dưới.
  - **Tuyệt đối không commit các đoạn code chết (dead code / code bị comment-out)** lên repository Git.
- **Tuân thủ tuyệt đối quy tắc đặt tên**: Luôn tuân thủ chuẩn quy tắc đặt tên cho hàm, biến, component và hằng số trong toàn bộ codebase.
- **Quản lý Constants tập trung**: Các trạng thái (booking status, role, regex...) bắt buộc phải khai báo trong file **`src/lib/constants.ts` (FE)** hoặc **`src/lib/constants.js` (BE)**.
- **Giữ cho Component rõ ràng, mạch lạc**: Một component có thể dài nếu chứa nhiều logic Form/UI phức tạp, tuy nhiên cần giữ code mạch lạc, dễ hiểu. Nếu có các khối UI độc lập hoặc tái sử dụng được, hãy chủ động chia nhỏ thành các component con (`components/`).
- **Logic ở Backend**: `Controllers` nên mỏng (chỉ tiếp nhận request & trả response), `Services` nên dày (chứa toàn bộ business logic).
- **Tái sử dụng các hàm tiện ích (Helpers)**: Luôn tự hỏi "Đoạn code/hàm này có dùng lại ở chỗ khác không?". Nếu có, hãy đưa vào các nơi dùng chung: `components/` (UI FE), **`src/lib/helper.ts` (Hàm tiện ích dùng chung cho cả FE & BE)** hoặc `middlewares/` (Bộ lọc BE).

---

## 🏷️ Quy tắc đặt tên (Naming Conventions)

> [!IMPORTANT]
> **Bắt buộc tuân thủ quy tắc đặt tên** dưới đây cho tất cả thành viên khi viết code:

| Loại | Quy tắc | Ví dụ |
| :--- | :--- | :--- |
| **Biến & Hàm** | `camelCase` (Hàm nên bắt đầu bằng động từ diễn tả hành động: `get...`, `fetch...`, `create...`, `update...`, `handle...`) | `getUserData`, `isModalOpen`, `handleLogin` |
| **Component, Class & Type** | `PascalCase` | `UserModel`, `IReview`, `ReviewListPage` |
| **Hằng số & Trạng thái** | `UPPER_SNAKE_CASE` | `BOOKING_STATUS_PENDING`, `API_BASE_URL` |
| **Biến Boolean** | Thêm tiền tố `is`, `has`, `should` | `isLoading`, `hasError` |

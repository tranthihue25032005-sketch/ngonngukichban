# 🚀 Hướng Dẫn Cài Đặt & Chạy Dự Án Vintage Fade Barber

Tài liệu hướng dẫn chi tiết từng bước, từ khâu cài đặt phần mềm cho đến khi chạy thành công toàn bộ hệ thống (Database + Backend + Frontend).

---

## 📌 Mục Lục

1. [Cài đặt phần mềm cần thiết](#-phần-1-cài-đặt-phần-mềm-cần-thiết)
2. [Clone mã nguồn dự án](#-phần-2-clone-mã-nguồn-dự-án)
3. [Khởi chạy Database bằng Docker](#-phần-3-khởi-chạy-database-bằng-docker)
4. [Kết nối Database bằng DataGrip (tuỳ chọn)](#-phần-4-kết-nối-database-bằng-datagrip-tuỳ-chọn)
5. [Cài đặt & chạy Backend](#️-phần-5-cài-đặt--chạy-backend)
6. [Cài đặt & chạy Frontend](#-phần-6-cài-đặt--chạy-frontend)
7. [Tóm tắt luồng chạy hàng ngày](#-phần-7-tóm-tắt-luồng-chạy-hàng-ngày)
8. [Xử lý lỗi thường gặp](#-phần-8-xử-lý-lỗi-thường-gặp)

---

## 📦 Phần 1: Cài Đặt Phần Mềm Cần Thiết

Trước khi bắt đầu, hãy cài đặt đầy đủ các phần mềm sau lên máy tính:

| # | Phần mềm | Mục đích | Link tải |
|---|----------|----------|----------|
| 1 | **Node.js** (v18 trở lên, khuyến nghị LTS) | Chạy Backend & Frontend | [https://nodejs.org](https://nodejs.org) |
| 2 | **Git** | Clone mã nguồn từ GitHub | [https://git-scm.com](https://git-scm.com) |
| 3 | **Docker Desktop** | Chạy Database PostgreSQL trong container | [https://docker.com/products/docker-desktop](https://www.docker.com/products/docker-desktop) |
| 4 | **Visual Studio Code** (khuyến nghị) | Code editor | [https://code.visualstudio.com](https://code.visualstudio.com) |
| 5 | **DataGrip** hoặc **DBeaver** (tuỳ chọn) | Xem và quản lý Database bằng giao diện | [https://jetbrains.com/datagrip](https://www.jetbrains.com/datagrip/) |

### ✅ Kiểm tra sau khi cài đặt

Mở **Terminal** (CMD / PowerShell / Git Bash) và chạy lần lượt:

```bash
node -v          # Kết quả mong đợi: v18.x.x hoặc cao hơn
npm -v           # Kết quả mong đợi: 9.x.x hoặc cao hơn
git --version    # Kết quả mong đợi: git version 2.x.x
docker --version # Kết quả mong đợi: Docker version 2x.x.x
```

> ⚠️ Nếu lệnh nào báo lỗi `'xxx' is not recognized`, nghĩa là phần mềm đó chưa được cài hoặc chưa thêm vào PATH. Hãy cài lại và restart terminal.

---

## 📥 Phần 2: Clone Mã Nguồn Dự Án

Mở terminal và chạy:

```bash
git clone https://github.com/manhanh3011/web_booking_haircut.git
```

Sau khi clone xong, cấu trúc thư mục sẽ như sau:

```
vintage-fade-barber/          ← 📂 THƯ MỤC GỐC (root)
├── backend/                  ← 📂 Server (Node.js + Express + Sequelize)
├── frontend/                 ← 📂 Giao diện (React + Vite + Ant Design)
├── docs/                     ← 📂 Tài liệu
├── docker-compose.yml        ← 🐳 File cấu hình Docker cho Database
└── .gitignore
```

> 💡 **Mẹo:** Mở cả thư mục `vintage-fade-barber` trong VSCode bằng lệnh:
> ```bash
> code vintage-fade-barber
> ```

---

## 🐳 Phần 3: Khởi Chạy Database Bằng Docker

Dự án sử dụng **PostgreSQL 17** chạy trong Docker container.

### Bước 3.1: Mở Docker Desktop

Đảm bảo ứng dụng **Docker Desktop** đã khởi động và đang chạy (biểu tượng Docker ở thanh taskbar có màu xanh).

### Bước 3.2: Chạy lệnh tạo Database

```
📂 Đứng tại: vintage-fade-barber/     (thư mục gốc - chứa file docker-compose.yml)
```

```bash
docker-compose up -d
```

| Thông số | Giá trị |
|----------|---------|
| **Container name** | `vintage_fade_db` |
| **Database name** | `vintage_fade_barber` |
| **Username** | `postgres` |
| **Password** | `123456` |
| **Host** | `localhost` |
| **Port** | `5434` (map từ port 5432 bên trong container) |

### Bước 3.3: Kiểm tra container đang chạy

```bash
docker ps
```

Kết quả mong đợi: Thấy container `vintage_fade_db` có STATUS là `Up`.

```
CONTAINER ID   IMAGE         ...   STATUS         PORTS                    NAMES
abc123def456   postgres:17   ...   Up 2 minutes   0.0.0.0:5434->5432/tcp   vintage_fade_db
```

> ⚠️ Nếu không thấy container, hãy kiểm tra Docker Desktop đã bật chưa, rồi chạy lại `docker-compose up -d`.

---

## 🔍 Phần 4: Kết Nối Database Bằng DataGrip (Tuỳ Chọn)

Phần này **không bắt buộc**, nhưng giúp bạn xem trực quan dữ liệu trong Database.

### Dùng DataGrip:

1. Mở **DataGrip** → Click dấu **`+`** → **Data Source** → **PostgreSQL**
2. Điền thông tin kết nối:

   | Trường | Giá trị |
   |--------|---------|
   | Host | `localhost` |
   | Port | `5434` |
   | User | `postgres` |
   | Password | `123456` |
   | Database | `vintage_fade_barber` |

3. Click **Test Connection** → Nếu hiện ✅ thì đã kết nối thành công
4. Click **OK** để lưu

### Dùng DBeaver (miễn phí):

Tương tự DataGrip, tạo connection mới với PostgreSQL và điền cùng thông tin ở trên.

---

## ⚙️ Phần 5: Cài Đặt & Chạy Backend

> 🔔 **Lưu ý quan trọng:** Tất cả các lệnh trong phần này đều phải chạy từ thư mục `backend/`.

### Bước 5.1: Mở terminal và di chuyển vào thư mục backend

```
📂 Đứng tại: vintage-fade-barber/backend/
```

```bash
cd backend
```

### Bước 5.2: Cài đặt thư viện (dependencies)

```bash
npm install
```

> ⏳ Lệnh này sẽ tải và cài đặt toàn bộ thư viện cần thiết được liệt kê trong `package.json`. Chỉ cần chạy 1 lần (hoặc khi có thay đổi dependencies).

### Bước 5.3: Tạo file biến môi trường `.env`

Tạo file `.env` bên trong thư mục `backend/` với nội dung sau:

```
📂 File cần tạo: vintage-fade-barber/backend/.env
```

```env
PORT=3000

DB_HOST=localhost
DB_PORT=5434
DB_NAME=vintage_fade_barber
DB_USER=postgres
DB_PASSWORD=123456

VNP_TMN_CODE=0UUSA5RJ
VNP_HASH_SECRET=AIOTU7F0PJ23OLK1SRX9EGQCX2WPPJWV
VNP_URL=https://sandbox.vnpayment.vn/paymentv2/vpcpay.html
VNP_RETURN_URL=http://localhost:5173/payment-result

TEST_EMAIL_ONLY=<email-test-của-bạn>
EMAIL_USER=<email-gửi-mail>
EMAIL_PASS=<app-password-của-email>

GEMINI_API_KEY=<api-key-gemini>

JWT_SECRET=your_super_secret_key_here
FRONTEND_URL=http://localhost:5173
```

> ⚠️ File `.env` đã bị `.gitignore` nên **không có trên GitHub**. Bạn phải tạo thủ công hoặc xin từ người quản lý dự án.

### Bước 5.4: Chạy Migration (tạo bảng trong Database)

> ❗ **Quan trọng:** Bước này **bắt buộc phải chạy** ở lần đầu tiên, hoặc khi có migration mới.
> Trước khi chạy, đảm bảo Docker container `vintage_fade_db` đang chạy (xem Phần 3).

```
📂 Đứng tại: vintage-fade-barber/backend/
```

```bash
npx sequelize-cli db:migrate
```

Kết quả mong đợi:
```
== 20260616012728-create-service-categories-table: migrating =======
== 20260616012728-create-service-categories-table: migrated (0.045s)
== 20260620103949-create-services-table: migrating =======
...
```

### Bước 5.5: Chạy Seeder (thêm dữ liệu mẫu)

> ❗ **Chỉ chạy 1 lần** ở lần setup đầu tiên. Không chạy lại nếu database đã có dữ liệu.

```bash
npx sequelize-cli db:seed:all
```

Kết quả mong đợi:
```
== 20260625183205-demo-services: migrating =======
== 20260625183205-demo-services: migrated (0.123s)
...
```

### Bước 5.6: Khởi chạy Backend Server

```bash
npm run dev
```

Kết quả mong đợi:
```
Database connected
Server running at http://localhost:3000
```

> ✅ Backend đang chạy tại **http://localhost:3000**. Giữ terminal này mở, **không đóng lại**.

---

## 🎨 Phần 6: Cài Đặt & Chạy Frontend

> 🔔 **Mở thêm một terminal MỚI** (Terminal 2), để chạy song song với Backend.

### Bước 6.1: Di chuyển vào thư mục frontend

```
📂 Đứng tại: vintage-fade-barber/frontend/
```

```bash
cd frontend
```

### Bước 6.2: Cài đặt thư viện (dependencies)

```bash
npm install
```

### Bước 6.3: Tạo file biến môi trường `.env`

Tạo file `.env` bên trong thư mục `frontend/` với nội dung:

```
📂 File cần tạo: vintage-fade-barber/frontend/.env
```

```env
VITE_API_URL=http://localhost:3000/api
```

> 💡 Đường dẫn API phải khớp với PORT mà Backend đang chạy (mặc định là `3000`).

### Bước 6.4: Khởi chạy Frontend

```bash
npm run dev
```

Kết quả mong đợi:
```
  VITE v6.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: http://192.168.x.x:5173/
```

> ✅ Frontend đang chạy tại **http://localhost:5173**. Nhấn `Ctrl + Click` vào link để mở trình duyệt.

---

## ♻️ Phần 7: Tóm Tắt Luồng Chạy Hàng Ngày

Sau khi đã setup xong lần đầu, những ngày tiếp theo chỉ cần **3 bước**:

```
┌─────────────────────────────────────────────────────────────────┐
│                    🔄 DAILY WORKFLOW                            │
│                                                                 │
│  Bước 1: Mở Docker Desktop (đảm bảo container đang chạy)       │
│          → Nếu container đã tắt: docker-compose up -d           │
│                                                                 │
│  Bước 2: Terminal 1 — Chạy Backend                              │
│          cd backend                                             │
│          npm run dev                                            │
│                                                                 │
│  Bước 3: Terminal 2 — Chạy Frontend                             │
│          cd frontend                                            │
│          npm run dev                                            │
│                                                                 │
│  🌐 Truy cập: http://localhost:5173                             │
└─────────────────────────────────────────────────────────────────┘
```

### Khi đồng đội push migration mới:

Nếu ai đó trong nhóm push thêm file migration, bạn cần chạy lại:

```
📂 Đứng tại: vintage-fade-barber/backend/
```

```bash
git pull
npm install                       # nếu có thêm thư viện mới
npx sequelize-cli db:migrate      # chạy các migration mới
```

---

## 🔧 Phần 8: Xử Lý Lỗi Thường Gặp

### ❌ Lỗi: `ECONNREFUSED 127.0.0.1:5434`
**Nguyên nhân:** Docker container chưa chạy.
**Cách sửa:**
```bash
# Đứng tại thư mục gốc (vintage-fade-barber/)
docker-compose up -d
```

### ❌ Lỗi: `SequelizeDatabaseError: relation "xxx" does not exist`
**Nguyên nhân:** Chưa chạy migration.
**Cách sửa:**
```bash
# Đứng tại thư mục backend/
npx sequelize-cli db:migrate
```

### ❌ Lỗi: `Error: Cannot find module 'xxx'`
**Nguyên nhân:** Chưa cài thư viện hoặc có thư viện mới.
**Cách sửa:**
```bash
# Đứng tại thư mục bị lỗi (backend/ hoặc frontend/)
npm install
```

### ❌ Lỗi: `EADDRINUSE: address already in use :::3000`
**Nguyên nhân:** Port 3000 đã bị chiếm bởi ứng dụng khác.
**Cách sửa (Windows):**
```bash
netstat -ano | findstr :3000
taskkill /PID <số_PID> /F
```

### ❌ Lỗi: `docker-compose: command not found`
**Nguyên nhân:** Docker chưa cài hoặc phiên bản mới dùng cú pháp khác.
**Cách sửa:** Thử dùng:
```bash
docker compose up -d     # không có dấu gạch ngang (Docker Compose V2)
```

### ❌ Muốn reset toàn bộ Database (xoá hết data, tạo lại từ đầu):
```bash
# Đứng tại thư mục backend/
npx sequelize-cli db:migrate:undo:all    # Xoá tất cả bảng
npx sequelize-cli db:migrate             # Tạo lại bảng
npx sequelize-cli db:seed:all            # Nạp lại data mẫu
```

---

## 📋 Tổng Hợp Thứ Tự Các Lệnh (Lần Đầu Setup)

```
📂 vintage-fade-barber/              ← Thư mục gốc
│
├── docker-compose up -d              ← [1] Khởi chạy Database
│
├── 📂 backend/
│   ├── npm install                   ← [2] Cài thư viện Backend
│   ├── (Tạo file .env)              ← [3] Cấu hình biến môi trường
│   ├── npx sequelize-cli db:migrate  ← [4] Tạo bảng trong Database
│   ├── npx sequelize-cli db:seed:all ← [5] Nạp dữ liệu mẫu
│   └── npm run dev                   ← [6] Khởi chạy Backend
│
└── 📂 frontend/
    ├── npm install                   ← [7] Cài thư viện Frontend
    ├── (Tạo file .env)              ← [8] Cấu hình biến môi trường
    └── npm run dev                   ← [9] Khởi chạy Frontend

🌐 Truy cập: http://localhost:5173
```

---

## 👥 Tài Khoản Mẫu (Sau Khi Seed)

| Vai trò | Email | Mật khẩu |
|---------|-------|-----------|
| Admin | `admin@gmail.com` | `123456` |
| Lễ tân | `receptionist@gmail.com` | `123456` |
| Barber | `barber@gmail.com` | `123456` |
| Barber | `anhtm@barber.com` | `123456` |
| Barber | `congnv@barber.com` | `123456` |
| Khách hàng | `customer@gmail.com` | `123456` |

> 💡 Danh sách tài khoản đầy đủ xem trong file seeder tại `backend/seeders/`.

---

🎉 **Chúc bạn setup thành công và code vui vẻ!**

# 🐙 Hướng dẫn sử dụng Git và GitHub

Tài liệu này quy định các chuẩn mực khi làm việc với Git và GitHub trong dự án, giúp code luôn đồng bộ, dễ quản lý và hạn chế tối đa các conflict (xung đột) không đáng có.

---

## 🌿 1. Quy tắc đặt tên nhánh (Branch Naming)

Khi bắt đầu làm một task mới, hãy tạo một nhánh mới với tên gọi theo chuẩn sau:

> [!IMPORTANT]
> **Tuyệt đối không code trực tiếp trên nhánh `main` (hoặc `master`)**.

| Loại nhánh | Mục đích sử dụng | Ví dụ |
| :--- | :--- | :--- |
| `feature/` | Dùng khi phát triển một tính năng mới. | `feature/login-page` |
| `bugfix/` | Dùng khi sửa một lỗi thông thường. | `bugfix/user-login-error` |
| `hotfix/` | Dùng khi sửa lỗi nghiêm trọng cần deploy gấp lên production. | `hotfix/payment-crash` |
| `refactor/` | Dùng khi tối ưu hóa, dọn dẹp lại code nhưng không đổi logic. | `refactor/button-component` |

> [!NOTE]
> Tên nhánh viết thường (lowercase), không dấu, phân cách nhau bằng dấu gạch ngang `-`.

---

## 📝 2. Quy tắc Commit Code (Commit Message)

Dự án áp dụng chuẩn **Conventional Commits**. Mỗi commit message cần rõ ràng, mô tả chính xác những gì đã thay đổi. 

**Cấu trúc:** `<loại-commit>: <Mô tả ngắn gọn>`

| Loại commit | Mô tả | Ví dụ |
| :--- | :--- | :--- |
| `feat:` | Thêm một tính năng mới. | `feat: thêm API tạo review mới` |
| `fix:` | Sửa một lỗi (bug). | `fix: sửa lỗi crash khi chưa đăng nhập` |
| `docs:` | Cập nhật tài liệu (README, hướng dẫn...). | `docs: cập nhật hướng dẫn git` |
| `style:` | Sửa format code, CSS, khoảng trắng (không đổi logic). | `style: căn giữa nút submit` |
| `refactor:` | Sửa lại cấu trúc code nhưng không thay đổi chức năng. | `refactor: gộp 2 hàm tính toán thành 1` |
| `chore:` | Các tác vụ linh tinh (cập nhật thư viện, cấu hình tool). | `chore: cập nhật thư viện axios` |

> [!TIP]
> Nên commit nhỏ, thường xuyên. Đừng code xong cả hệ thống rồi mới commit một cục to tướng. Việc này giúp dễ dàng tìm lại lỗi và xem lại lịch sử code sau này.

---

## 🔄 3. Quy trình làm việc hàng ngày (Workflow)

Để tránh conflict và mất code, hãy tuân thủ các bước sau:

### Bước 1: Cập nhật code mới nhất từ nhánh gốc (trước khi tạo nhánh mới)
Luôn đảm bảo nhánh `main` của bạn ở local đã được cập nhật mới nhất từ GitHub.
```bash
git checkout main
git pull origin main
```

### Bước 2: Tạo nhánh mới để làm việc
Hãy đảm bảo bạn đang đứng ở nhánh `main` khi chạy lệnh này.
```bash
git checkout -b feature/ten-nhanh-cua-ban
```

### Bước 3: Code và Commit
Sau khi code xong một phần nào đó (hoặc đạt được 1 milestone nhỏ), hãy commit nó lại.
```bash
git add .
git commit -m "feat: hoàn thành giao diện đăng nhập"
```

### Bước 4: Lấy code mới nhất trước khi push (Rất quan trọng!)
Trong lúc bạn đang code trên nhánh của mình, có thể đồng đội đã merge code mới vào `main`. Hãy kéo code mới về nhánh của bạn để giải quyết conflict (nếu có) trước khi push.
```bash
git pull origin main
```

> [!WARNING]
> Nếu có conflict, Git sẽ báo lỗi `Merge conflict`. Hãy mở VS Code lên, tìm các file bị conflict và chọn giữ lại code nào đúng. Sau khi xử lý xong thì `git add` và `git commit` lại các file đó.

### Bước 5: Push code lên GitHub
```bash
git push origin feature/ten-nhanh-cua-ban
```

---

## 🤝 4. Pull Request (PR) & Code Review

**Pull Request (PR)** là yêu cầu gộp code từ nhánh của bạn (ví dụ `feature/login`) vào nhánh chính (`main`). Chỉ nên tạo PR khi bạn đã làm xong hoàn chỉnh task của mình và code đã chạy ổn định.

1. Lên GitHub, vào repo của dự án. Bạn sẽ thấy một nút hiển thị **"Compare & pull request"** ở nhánh bạn vừa push. Hãy bấm vào đó.
2. **Tiêu đề PR**: Rõ ràng, dễ hiểu (VD: *Hoàn thành tính năng Đăng Nhập*).
3. **Mô tả PR**: Liệt kê ngắn gọn bạn đã làm những gì trong PR này. Có thể đính kèm ảnh chụp màn hình nếu làm giao diện (rất khuyến khích).
4. Thêm đồng đội vào phần **Reviewers** để họ xem code giúp bạn.
5. **Tuyệt đối không bao giờ tự Merge code của mình vào main** trừ khi đã được đồng đội Approve (chấp thuận).
6. Sau khi PR được merge thành công vào `main`, hãy xóa nhánh feature đó trên GitHub để giữ repo gọn gàng.

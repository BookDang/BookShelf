# BookShelf

Hệ thống quản lý thư viện trên nền tảng web: quản lý danh mục sách, kho sách, độc giả và hoạt động mượn trả.

## Tài liệu

- [Tiến độ dự án](docs/project-status.md) — dự án đang ở giai đoạn nào, việc đã xong và việc tiếp theo.
- Yêu cầu hệ thống:
  - [User Stories](docs/requirements/user-stories.md)
  - [Yêu cầu chức năng](docs/requirements/functional-requirements.md)
  - [Yêu cầu phi chức năng](docs/requirements/non-functional-requirements.md)
  - [Quy tắc nghiệp vụ](docs/requirements/business-rules.md)
- [Kiến trúc tổng thể](docs/architecture/overview.md) — cấu trúc mã nguồn, module, xác thực, tác vụ nền, triển khai.
- [Quyết định kiến trúc (ADR)](docs/architecture/adr/README.md) — các quyết định kỹ thuật quan trọng và lý do.
- [Thiết kế cơ sở dữ liệu](docs/architecture/database.md) — bảng, cột, ràng buộc, tìm kiếm không dấu, tài khoản cơ sở dữ liệu, cách làm việc với migration.
- [Quy ước API](docs/architecture/api-conventions.md) — phương thức, phân trang, định dạng lỗi, chống gửi trùng, chống ghi đè, ngày giờ; cách giao diện xử lý phản hồi.
- [Quy ước đặt tên và viết mã](docs/development/coding-conventions.md) — tên tệp, biến, class, API, bảng, cột, biến môi trường; import, chú thích, định dạng.
- [Cài đặt môi trường phát triển](docs/development/local-setup.md) — chạy toàn bộ hệ thống trên máy bằng Docker Compose và pnpm.
- [Quy trình làm việc với Git](CONTRIBUTING.md) — đặt tên nhánh, quy tắc commit, Pull Request và review.

# Nguyên tắc cho Claude

Quy tắc về issue, nhánh và commit nằm trong [CONTRIBUTING.md](CONTRIBUTING.md). File này quy định cách Claude làm việc với người phát triển.

## Đọc tài liệu trước khi đề xuất

Trước khi đề xuất cấu trúc, công cụ, cấu hình hoặc viết code:

1. **Đọc tài liệu của dự án:** issue liên quan, code hiện có và tài liệu đúng phạm vi trong bảng dưới.
2. **Đọc tài liệu chính thức** của công nghệ, đúng phiên bản dự án đang dùng.
3. **Nêu căn cứ khi đề xuất:** kèm link đã đọc, và nói rõ điểm nào theo tài liệu, điểm nào là thông lệ, điểm nào là lựa chọn riêng.
4. **Khi đề xuất công cụ hoặc thư viện:** nêu các lựa chọn thay thế và lý do chọn.

Nếu chưa kiểm tra được tài liệu thì phải nói rõ, không trình bày như điều chắc chắn.

| Khi làm việc với                      | Đọc                                                      |
| ------------------------------------- | -------------------------------------------------------- |
| Issue, nhánh, commit, pull request    | `CONTRIBUTING.md`                                        |
| Tên trong code, database, API, Docker | `docs/naming-conventions.md`, phần liên quan             |
| Workspace, thư viện, biến môi trường  | `docs/architecture/monorepo.md`                          |
| `apps/web`                            | `docs/architecture/frontend-fsd.md`                      |
| Docker                                | `docs/docker-commands.md`, `docs/test-docker-compose.md` |

## Xác nhận từng file

Áp dụng cho mọi file được tạo hoặc sửa, kể cả file cấu hình và tài liệu. Mỗi lần chỉ làm một file:

1. **Trước khi viết:** nêu tên file, mục đích, lý do cần sửa và nội dung dự kiến, rồi chờ xác nhận.
2. **Sau khi viết:** nói mục đích của file và lý do của từng thay đổi trước, bằng lời dễ hiểu. Sau đó mới đến chi tiết từng phần, file liên quan và những gì đã kiểm tra.
3. **Dừng lại:** chỉ sang file tiếp theo khi đã được xác nhận.

## Xác nhận từng bước Git

Commit, push, mở pull request, merge, tạo nhánh và xóa nhánh là các bước riêng, mỗi bước cần một lần xác nhận:

1. **Trước khi chạy:** nêu lệnh, file hoặc commit liên quan, message hoặc tiêu đề, và tác động.
2. **Sau khi chạy:** báo kết quả rồi dừng.

Không gộp nhiều bước Git, hoặc một bước Git với việc viết file, vào cùng một câu hỏi.

Tạo issue hoặc sửa nội dung issue cũng cần xác nhận, trừ các việc trong mục "Việc không cần hỏi lại".

## Kiểm tra theo loại thay đổi

Lệnh của từng job nằm trong `CONTRIBUTING.md`, mục 5.

| Thay đổi                             | Cần chạy                            |
| ------------------------------------ | ----------------------------------- |
| Chỉ tài liệu                         | `pnpm format:check`                 |
| Code hoặc cấu hình                   | Job "Chất lượng code"               |
| Thư viện, Dockerfile, `compose.yaml` | Thêm job "Docker Compose"           |
| Trước khi push                       | Các mục trên và `pnpm commit:check` |

Báo rõ đã chạy gì, kết quả ra sao và phần nào chưa chạy.

## Dữ liệu bí mật

Không đọc hoặc in giá trị trong `.env`. `docker compose config` và `docker inspect` in ra cả mật khẩu, nên chỉ dùng `config --quiet` và `inspect -f` với trường cần xem. Cần biết tên biến thì đọc `.env.example`.

## Việc không cần hỏi lại

- Gán issue cho `BookDang`.
- Định dạng file bằng Prettier, nếu chỉ thay đổi cách trình bày. Làm xong thì báo lại.
- Sau khi merge vào `develop`: kiểm tra issue đã tự đóng, nếu chưa thì đóng.
- Đánh dấu tiêu chí đã đạt trong issue và pull request.
- Đổi status của issue trong GitHub Project theo bảng dưới.

| Status        | Chuyển sang khi                                                |
| ------------- | -------------------------------------------------------------- |
| `Backlog`     | Issue còn điểm "Chưa xác định" hoặc đang chờ issue khác        |
| `Todo`        | Issue đã rõ và có thể bắt đầu ngay                             |
| `In Progress` | Đã tạo nhánh                                                   |
| `Testing`     | Đã viết xong và commit, đang chạy kiểm tra                     |
| `In Review`   | Đã mở pull request                                             |
| `Done`        | Đã merge vào `develop`                                         |
| `Blocked`     | Đang làm thì phải dừng để chờ; ghi lý do vào comment của issue |

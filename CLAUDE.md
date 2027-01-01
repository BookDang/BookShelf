# Nguyên tắc cho Claude

Quy tắc về issue, nhánh và commit nằm trong [CONTRIBUTING.md](CONTRIBUTING.md). File này quy định cách Claude làm việc với người phát triển.

## Đọc tài liệu trước khi đề xuất

Trước khi đề xuất cấu trúc, công cụ, cấu hình hoặc viết code:

1. **Đọc tài liệu của dự án:** `CONTRIBUTING.md`, `docs/`, issue liên quan và code hiện có.
2. **Đọc tài liệu chính thức** của công nghệ, đúng phiên bản dự án đang dùng.
3. **Nêu căn cứ khi đề xuất:** kèm link đã đọc, và nói rõ điểm nào theo tài liệu, điểm nào là thông lệ, điểm nào là lựa chọn riêng.

Nếu chưa kiểm tra được tài liệu thì phải nói rõ, không trình bày như điều chắc chắn.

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

## Việc không cần hỏi lại

- Gán issue cho `BookDang`.
- Đổi status của issue trong GitHub Project: `In Progress` khi bắt đầu làm, `Done` khi đã merge.
- Đóng issue ngay sau khi pull request được merge vào `develop`.

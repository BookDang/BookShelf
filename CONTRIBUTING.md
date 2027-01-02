# Quy tắc làm việc

Các quy định khác của dự án:

- [Quy tắc đặt tên](docs/naming-conventions.md): code, database, API và Docker
- [Kiến trúc monorepo](docs/architecture/monorepo.md): vị trí của code, ranh giới giữa các app
- [Kiến trúc `web`](docs/architecture/frontend-fsd.md): các lớp của Feature-Sliced Design

## 1. 🎯 Tạo issue theo 5W1H

Mọi thay đổi đều bắt đầu từ một issue. Nội dung issue trả lời 6 câu hỏi:

| Câu hỏi   | Cần trả lời                                               |
| --------- | --------------------------------------------------------- |
| **Why**   | Vì sao cần làm? Vấn đề hiện tại là gì, không làm thì sao? |
| **What**  | Kết quả cần có là gì? Phần nào không thuộc issue này?     |
| **Who**   | Ai thực hiện? Ai dùng hoặc bị ảnh hưởng bởi kết quả?      |
| **When**  | Khi nào cần xong? Phụ thuộc hoặc đang chặn issue nào?     |
| **Where** | Thay đổi ở đâu: thư mục, service, môi trường nào?         |
| **How**   | Làm theo các bước nào? Kiểm tra thế nào để biết đã xong?  |

Nguyên tắc:

- Mỗi issue giải quyết một vấn đề. Nếu **What** có nhiều kết quả độc lập, tách thành nhiều issue.
- Viết **Why** trước **How**: chưa rõ lý do thì chưa chọn cách làm.
- Tiêu đề nêu kết quả, ví dụ "Dựng Docker Compose cho môi trường local", không viết chung chung như "Cập nhật Docker".
- Tiêu chí hoàn thành phải kiểm tra được bằng lệnh hoặc quan sát được.
- Câu nào chưa có câu trả lời thì ghi "Chưa xác định", không bỏ trống.
- Không đưa mật khẩu, token hoặc dữ liệu cá nhân vào issue.

Mẫu nội dung:

```markdown
## Why

## What

**Ngoài phạm vi:**

## Who

## When

## Where

## How

- [ ] Bước 1

**Tiêu chí hoàn thành:**

- [ ] Tiêu chí 1
```

## 2. 🌿 Tạo nhánh theo số issue

Nhánh làm việc tách từ `develop` và có tên `issue-<số issue>`. Ví dụ, issue #12 có nhánh `issue-12`.

- Tạo issue trước để có số, rồi mới tạo nhánh.
- Mỗi nhánh chỉ phục vụ một issue.
- Không thêm mô tả hoặc tiền tố vào tên nhánh, ví dụ `feat/docker` hay `issue-12-docker`.

```bash
git switch develop
git pull
git switch -c issue-12
```

Pull request merge vào `develop`, mô tả có dòng `Closes #12`. `develop` là nhánh mặc định nên GitHub [tự đóng issue](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue) khi pull request được merge.

## 3. 📝 Viết commit

Commit dựa trên [Conventional Commits](https://www.conventionalcommits.org/), có thêm số issue, mô tả viết bằng tiếng Việt:

```text
<type>(<scope>)(#<số issue>): <icon> <mô tả>

<nội dung: vì sao cần thay đổi, nếu tiêu đề chưa đủ rõ>
```

| Type       | Icon | Dùng khi                                        |
| ---------- | ---- | ----------------------------------------------- |
| `feat`     | ✨   | Thêm tính năng                                  |
| `fix`      | 🐛   | Sửa lỗi                                         |
| `docs`     | 📝   | Chỉ thay đổi tài liệu                           |
| `refactor` | ♻️   | Đổi cấu trúc code, không đổi hành vi            |
| `test`     | ✅   | Thêm hoặc sửa test                              |
| `build`    | 📦   | Thay đổi Dockerfile, cách build hoặc dependency |
| `ci`       | 👷   | Thay đổi CI                                     |
| `chore`    | 🔧   | Việc khác, không ảnh hưởng đến code chạy thật   |

`scope` là phần bị thay đổi: `web`, `api`, `nginx`, `postgres` hoặc `compose`. Bỏ `scope` nếu thay đổi không thuộc riêng phần nào, ví dụ `docs(#12): 📝 thêm quy tắc viết commit`.

Nguyên tắc:

- Mỗi commit chứa một thay đổi trọn vẹn. Nếu mô tả cần chữ "và" để nối hai việc khác nhau, tách thành hai commit.
- Mọi commit đều có số issue của nhánh đang làm, đặt ngay trước dấu hai chấm.
- Mỗi `type` dùng đúng một icon trong bảng, đặt sau dấu hai chấm.
- Mô tả nêu việc đã làm, viết thường chữ đầu, không có dấu chấm cuối câu. Tiêu đề nên dưới 72 ký tự.
- Không commit file `.env`, mật khẩu hoặc token.
- Không thêm chữ ký AI, ví dụ `Co-Authored-By` của công cụ AI.

Ví dụ:

```text
feat(api)(#12): ✨ thêm endpoint kiểm tra kết nối database
fix(nginx)(#12): 🐛 chuyển đúng đường dẫn /api sang NestJS
docs(#12): 📝 thêm quy tắc viết commit
```

Khi merge vào `develop`, dùng **squash merge** để mỗi issue thành một commit. Tiêu đề commit này dùng cùng định dạng ở trên. GitHub có thể tự thêm số pull request vào cuối tiêu đề, cần xóa phần đó để chỉ còn số issue.

## 4. 🔀 Viết mô tả pull request

Người đọc phải hiểu pull request làm gì và vì sao mà không cần mở từng file. Mô tả gồm 6 mục:

| Mục                   | Cần viết                                                  |
| --------------------- | --------------------------------------------------------- |
| **Mục đích**          | Vấn đề cần giải quyết, kèm `Closes #<số issue>`           |
| **Các việc trong PR** | Từng việc: làm gì, ở file nào, vì sao cần                 |
| **Ảnh hưởng**         | Thay đổi gì khi chạy, cần làm thêm bước nào sau khi merge |
| **Cần xem kỹ**        | Điểm dễ sai hoặc cần quyết định                           |
| **Kiểm tra**          | Đã chạy gì, kết quả ra sao, phần nào chưa kiểm tra        |
| **Việc còn lại**      | Việc chưa làm và issue theo dõi                           |

Nguyên tắc:

- Tiêu đề dùng cùng định dạng với commit, vì sẽ thành tiêu đề commit khi squash merge.
- Mỗi việc đều có lý do, không chỉ liệt kê file đã sửa.
- Thay đổi nằm ngoài phạm vi issue phải được nêu rõ.
- Mục nào không có nội dung thì ghi "Không có", không xóa mục.
- Không đưa mật khẩu, token hoặc dữ liệu cá nhân vào mô tả.

Ví dụ cho mục **Các việc trong PR**:

- ❌ Sửa `compose.yaml`
- ✅ Thêm health check cho `api` trong `compose.yaml`, để Docker phát hiện khi `api` mất kết nối database

## 5. ✅ Kiểm tra trước khi merge

`develop` và `main` chỉ nhận thay đổi qua pull request. GitHub chặn merge cho đến khi 4 job CI đều xanh:

| Job                  | Chạy trên máy trước khi push                                                                               |
| -------------------- | ---------------------------------------------------------------------------------------------------------- |
| **Chất lượng code**  | `pnpm format:check`, `pnpm lint`, `pnpm -r typecheck`, `pnpm commit:test`, `pnpm -r test`, `pnpm -r build` |
| **Docker Compose**   | `docker compose up --build -d --wait`                                                                      |
| **Quét secret**      | Chỉ chạy trên CI                                                                                           |
| **Định dạng commit** | `pnpm commit:check`                                                                                        |

Sửa tiêu đề commit khi chưa push dễ hơn nhiều, nên chạy `pnpm commit:check` trước mỗi lần push.

Nhánh phải có code mới nhất của `develop` thì mới merge được. Cập nhật bằng rebase, vì commit `Merge ...` không đúng định dạng và bị CI từ chối:

```bash
git fetch origin
git rebase origin/develop
git push --force-with-lease
```

`--force-with-lease` chỉ ghi đè nhánh trên GitHub khi không có commit mới mà máy bạn chưa biết.

## 6. 🔍 Review pull request

Đọc lại toàn bộ thay đổi trên GitHub trước khi merge, kể cả khi tự review. Danh sách này chỉ gồm những điểm CI không kiểm tra được.

**Mọi pull request:**

- [ ] Thay đổi đúng phạm vi của issue, phần nằm ngoài đã nêu trong mô tả
- [ ] Hành vi mới có test, hoặc mô tả ghi rõ vì sao chưa có
- [ ] Tài liệu liên quan đã được cập nhật

**Khi thêm thư viện, workspace hoặc biến môi trường** ([Kiến trúc monorepo](docs/architecture/monorepo.md)):

- [ ] App không khai báo hoặc import app khác, `packages/` không phụ thuộc `apps/`
- [ ] Thư viện được khai báo ở đúng workspace dùng nó
- [ ] Service chỉ nhận những biến môi trường nó cần

**Khi sửa `web`** ([Kiến trúc `web`](docs/architecture/frontend-fsd.md)):

- [ ] File trong `app/` chỉ định tuyến
- [ ] `"use client"` đặt ở phần nhỏ nhất cần tương tác, và chỉ nhận dữ liệu nó cần
- [ ] Code đọc giá trị bí mật hoặc gọi dịch vụ nội bộ có `import "server-only"`
- [ ] Đến khi cài Steiger ở [#5](https://github.com/BookDang/BookShelf/issues/5): kiểm tra cả hướng import giữa các lớp và public API

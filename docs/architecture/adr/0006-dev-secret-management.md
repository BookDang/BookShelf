# ADR-0006: Quản lý secret ở máy phát triển bằng OpenBao

- **Trạng thái:** Đã chấp nhận
- **Ngày:** 05/12/2026
- **Issue:** #81 (sub-issue #82 → #85)

## Bối cảnh

- Thông tin bí mật không được nằm trong mã nguồn (NFR-05-12). Trên VPS, mật khẩu nằm trong biến môi trường hoặc tệp cấu hình ngoài repo, quyền đọc hạn chế ([overview](../overview.md) mục 10); VPS không chạy Docker (ADR-0001).
- Ở máy phát triển, Docker Compose chạy PostgreSQL và, với profile `full`, cả `migrate`, `api`, `web`, nginx ([local-setup.md](../../development/local-setup.md)). Trước #80, mật khẩu cơ sở dữ liệu đi qua biến môi trường của container nên lộ qua `docker inspect`, và mọi dịch vụ đều biết mọi mật khẩu.
- Dự án muốn máy phát triển giả lập cách quản lý secret của môi trường thật, theo nguyên tắc quyền tối thiểu: có kho secret, quản trị viên và từng dịch vụ có danh tính và quyền riêng, dịch vụ chỉ nhận đúng secret của mình. PR #80 làm bước đầu bằng OpenBao dev mode; ADR này chốt cách làm đầy đủ.

## Quyết định

Chỉ áp dụng cho máy phát triển (`compose.yaml`). Cách quản lý secret trên VPS chốt trong #18.

| Việc | Chọn | Phiên bản (05/12/2026) |
|---|---|---|
| Kho secret | OpenBao, image `openbao/openbao` | 2.7.3 |
| Lưu trữ | Integrated storage (raft) trong volume `openbao-data` | |
| Unseal | Static seal: khóa 32 byte do `openbao-keygen` tạo một lần trong `.secrets/openbao/` | |
| Khởi tạo | Self-initialization (khối `initialize` trong `infra/docker/openbao/config.hcl`) | |
| Audit | Audit device dạng tệp khai báo trong cấu hình, ghi vào volume `openbao-logs` | |
| Danh tính người | Auth `userpass`, tài khoản `admin` với policy `bookshelf-admin` | |
| Danh tính dịch vụ | Auth `approle`, một role và một policy chỉ đọc cho mỗi dịch vụ | |
| Đưa secret tới container | OpenBao Agent render tệp bằng template, Compose `secrets:` gắn vào `/run/secrets/<dịch vụ>/` | |

### 1. Kho secret chạy server mode

OpenBao chạy server mode, không dùng dev mode: dữ liệu còn sau khi khởi động lại, mọi truy cập phải qua policy. Static seal giúp kho tự unseal khi khởi động mà không cần người nhập khóa. Listener không bật TLS vì cổng 8200 chỉ mở trên `127.0.0.1` và kho chỉ chứa mật khẩu dùng thử.

### 2. Khởi tạo khai báo, không ai cầm root token

Lần đầu khởi động với storage rỗng, OpenBao tự chạy các request trong khối `initialize`: bật KV v2 ở `secret/`, bật auth `userpass` và `approle`, tạo policy, role và tài khoản `admin`. OpenBao tự tạo root token cho các request này, không trả ra ngoài và thu hồi ngay sau đó. Audit device khai báo bằng khối `audit` vì OpenBao 2 không cho bật audit device qua API.

### 3. Danh tính và quyền

| Danh tính | Đăng nhập | Policy | Được làm |
|---|---|---|---|
| `admin` (người quản trị, do `openbao-admin` đóng vai) | `userpass` | `bookshelf-admin` | Ghi, đọc `secret/bookshelf/*`; đọc role ID và cấp secret ID cho đúng ba role dưới đây (trusted orchestrator). Không sửa policy, auth, audit hay cấu hình role |
| `bookshelf-postgres` | AppRole | `bookshelf-postgres` | Đọc `secret/bookshelf/postgres`, `migrator`, `app` (container PostgreSQL tạo hai tài khoản) |
| `bookshelf-migrate` | AppRole | `bookshelf-migrate` | Đọc `secret/bookshelf/migrator` |
| `bookshelf-api` | AppRole | `bookshelf-api` | Đọc `secret/bookshelf/app` |

Secret ID dùng được một lần, trong 10 phút; token của dịch vụ sống 5 phút. Mỗi mật khẩu một đường dẫn để mỗi policy chỉ cho đúng phần cần.

### 4. Luồng mỗi lần `docker compose up`

1. `openbao-keygen` tạo khóa seal nếu chưa có; `openbao` khởi động, tự unseal (lần đầu thì tự khởi tạo).
2. `openbao-admin` đăng nhập bằng `admin`, ghi mỗi mật khẩu **lần đầu tiên** (giá trị từ `.env` hoặc mặc định), rồi ghi role ID và một secret ID mới cho từng dịch vụ vào `.secrets/approle/<dịch vụ>/`.
3. `agent-postgres` (và `agent-migrate`, `agent-api` với profile `full`) đăng nhập bằng AppRole, render tệp mật khẩu vào `.secrets/<dịch vụ>/`, xóa tệp secret ID đã dùng, rồi thoát.
4. Dịch vụ nhận đúng thư mục của mình qua Compose `secrets:`. PostgreSQL đọc `POSTGRES_PASSWORD_FILE`; `migrate` và `api` nhận URL không có mật khẩu cộng `DATABASE_MIGRATOR_PASSWORD_FILE`, `DATABASE_PASSWORD_FILE` (`apps/api/src/database/database-url.ts`).

### 5. Phần không đổi

- `pnpm dev` vẫn đọc `apps/api/.env`; các biến `*_PASSWORD_FILE` là tùy chọn.
- CI dùng PostgreSQL riêng trong workflow, không chạy OpenBao.

## Lý do

- **OpenBao** là bản mã nguồn mở (MPL 2.0) tách từ HashiCorp Vault, cùng API, CLI và khái niệm (policy, AppRole, Agent), nên kiến thức dùng được cho cả Vault. Chạy được trong một container, không phụ thuộc nhà cung cấp đám mây.
- **Self-initialization và static seal** cho phép dựng kho từ một tệp cấu hình mà không có bước tay và không có root token nằm trong tệp hay biến môi trường nào. Đây là tính năng có ở OpenBao 2.x, Vault bản mã nguồn mở không có.
- **AppRole và OpenBao Agent** là mẫu chuẩn để dịch vụ lấy secret: dịch vụ không cần biết API của kho, chỉ đọc tệp. Ứng dụng chỉ thêm một hàm đọc tệp, không phụ thuộc OpenBao.
- **Compose `secrets:`** giữ mật khẩu ngoài phần Env của container và cho mỗi dịch vụ chỉ thấy thư mục của mình.

## Hệ quả

**Tích cực:**

- `docker inspect` của `postgres`, `migrate`, `api` không còn mật khẩu; không dịch vụ nào đọc được secret của dịch vụ khác (403).
- Mọi thao tác với kho được ghi vào audit log.
- Kho, policy và role khai báo trong repo, ai dựng máy cũng có cùng cấu hình.

**Tiêu cực và rủi ro:**

| Rủi ro | Cách giảm |
|---|---|
| Mật khẩu vẫn nằm ở dạng tệp thường trong `.secrets/` trên máy; Compose `secrets:` khi không chạy Swarm chỉ là bind mount, không mã hóa | `.secrets/` có trong `.gitignore` và `.dockerignore`; chỉ chứa mật khẩu dùng thử của máy phát triển |
| Khóa static seal nằm cạnh dữ liệu trên cùng máy, nên không bảo vệ được dữ liệu nếu máy bị lộ | Chấp nhận ở máy phát triển. Môi trường thật dùng KMS hoặc HSM cho auto-unseal, hoặc unseal bằng Shamir |
| Mất `.secrets/openbao/unseal.key` mà còn volume `openbao-data` thì kho không mở được | `docker compose down -v` và xóa `.secrets`, dựng lại; mật khẩu dựng lại từ `.env` (local-setup.md mục 6) |
| `admin` là trusted orchestrator: vừa giữ secret vừa cấp secret ID cho dịch vụ, nên quyền khá rộng | Policy chỉ cho đúng ba role; ở môi trường thật nên tách thành pipeline triển khai riêng và dùng response wrapping |
| Self-init chỉ chạy một lần: sửa `config.hcl` (policy, role) không áp dụng cho volume đã khởi tạo | Ghi rõ trong local-setup.md: xóa volume `openbao-data` để khởi tạo lại |
| `file:` của Compose secret trỏ vào thư mục: Compose chỉ cam kết `file:` là tệp, thư mục chạy được vì Compose thường bind mount nguồn | Đã kiểm tra với Compose v5.7; nếu bản sau đổi hành vi, chuyển sang bind mount thường |
| Thêm 5 container chạy một lần và một dịch vụ OpenBao, `docker compose up` chậm hơn vài giây | Chấp nhận để có mô hình giống thật |

## Phương án đã cân nhắc

| Phương án | Lý do không chọn |
|---|---|
| Chỉ dùng `secrets:` với tệp trên máy, không có kho | Đơn giản nhưng không có danh tính, policy hay audit, không giả lập được quản lý secret |
| HashiCorp Vault | Cùng khái niệm nhưng giấy phép BSL từ 2023; bản mã nguồn mở không có self-initialization, phải viết script `operator init` và giữ root token |
| LocalStack (giả lập AWS Secrets Manager) | Gắn với một nhà cung cấp đám mây, nặng hơn; dự án chạy trên VPS |
| OpenBao dev mode (cách của #80) | Dữ liệu chỉ nằm trong bộ nhớ, root token cố định làm mọi việc, không giống môi trường thật |
| Service `openbao-init` chạy `bao operator init` bằng script | Root token và recovery key phải ghi ra tệp; self-initialization làm cùng việc mà không để lộ root token |
| Ứng dụng gọi thẳng API của OpenBao khi khởi động | Ứng dụng phải phụ thuộc OpenBao và giữ thông tin đăng nhập; Agent tách việc này khỏi mã nguồn |
| Một Agent chung cho mọi dịch vụ | Một danh tính đọc được mọi secret, trái với quyền tối thiểu |

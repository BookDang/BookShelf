# Cài đặt môi trường phát triển

- **Mục tiêu:** người chưa từng chạy dự án dựng được toàn bộ hệ thống trên máy cá nhân trong vòng 30 phút (NFR-06-05).
- **Liên quan:** [ADR-0001](../architecture/adr/0001-tech-stack.md) (Docker chỉ dùng khi phát triển), [ADR-0004](../architecture/adr/0004-nextjs-gateway.md) (Next.js là cổng duy nhất tới API), [ADR-0006](../architecture/adr/0006-dev-secret-management.md) (quản lý secret bằng OpenBao), [overview](../architecture/overview.md) mục 10 và 13, [database.md](../architecture/database.md) mục 6 (tài khoản cơ sở dữ liệu).

Docker Compose có hai cách chạy:

| Cách chạy | Lệnh | Chạy gì | Dùng khi |
|---|---|---|---|
| **Mặc định** | `docker compose up -d` | PostgreSQL 18, Mailpit và OpenBao (kho secret) trong Docker; web và api chạy trên máy bằng `pnpm dev`, tự tải lại khi sửa mã | Làm việc hằng ngày |
| **Đầy đủ** (profile `full`) | `docker compose --profile full up -d --build` | Thêm nginx → web → api, bản đã build, bố trí giống VPS: nginx chỉ chuyển tới Next.js, api không mở cổng ra ngoài | Kiểm tra toàn bộ chuỗi trước khi mở PR; chạy thử mà không cần cài Node.js |

## 1. Cài đặt trước

| Công cụ | Phiên bản | Ghi chú |
|---|---|---|
| Git | Bản mới | |
| Docker Desktop (hoặc Docker Engine kèm Compose) | Bản ổn định mới nhất | Cần Compose v2 trở lên (`docker compose version`) |
| Node.js | 26 (theo `.nvmrc`) | Chỉ cần cho cách chạy mặc định. Dùng [nvm](https://github.com/nvm-sh/nvm) hoặc [nvm-windows](https://github.com/coreybutler/nvm-windows): `nvm install 26`, `nvm use 26` |
| pnpm | Theo `packageManager` trong `package.json` | Node.js 26 không còn kèm Corepack: `npm install --global pnpm@12.23.0` |

Các cổng trên máy phải còn trống: 5432 (PostgreSQL), 1025 và 8025 (Mailpit), 8200 (OpenBao), 3000 và 4000 (cách chạy mặc định), 8080 (cách chạy đầy đủ). Mọi cổng chỉ mở trên `127.0.0.1`.

## 2. Cách chạy mặc định

```bash
git clone https://github.com/BookDang/BookShelf.git
cd BookShelf

# 1. OpenBao, PostgreSQL và Mailpit. PostgreSQL nhận mật khẩu từ OpenBao
#    (mục 5). Lần đầu, container PostgreSQL tạo hai tài khoản và cơ sở dữ liệu
#    bằng infra/database/create-database.sql (dùng chung với CI và VPS)
docker compose up -d

# 2. Biến môi trường của api: tệp mẫu đã khớp mật khẩu mặc định của Docker
cp apps/api/.env.example apps/api/.env

# 3. Thư viện, rồi tạo bảng bằng tài khoản bookshelf_migrator
pnpm install
pnpm --filter @bookshelf/api migration:run

# 4. Chạy web (http://localhost:3000) và api (127.0.0.1:4000), tự tải lại khi sửa mã
pnpm dev
```

`apps/web` không cần tệp `.env.local`: mặc định gọi api ở `http://127.0.0.1:4000` (xem `apps/web/.env.example`).

**Kiểm tra:**

- http://localhost:3000/api/health trả `{"status":"OK","database":"OK"}`: trình duyệt → tầng chuyển tiếp `/api` của Next.js → NestJS → PostgreSQL (NFR-09-03).
- http://localhost:8025: hộp thư Mailpit, nơi hiện mọi email api gửi đi. Không email nào ra khỏi máy.
- http://localhost:8200: giao diện OpenBao. Chọn phương thức đăng nhập bằng tên người dùng (auth `userpass`), đăng nhập `admin` / `admin` (đổi bằng `OPENBAO_ADMIN_PASSWORD`); mật khẩu cơ sở dữ liệu nằm trong `secret/` → `bookshelf/`.
- `pnpm test`: kiểm thử của cả ba gói; kiểm thử tích hợp (`*.integration.spec.ts`) chạy được vì PostgreSQL đang chạy. Các lệnh kiểm thử khác: [Kế hoạch kiểm thử](../testing/test-plan.md) mục 7.

## 3. Cách chạy đầy đủ

```bash
docker compose --profile full up -d --build
```

- Build một image chung (`infra/docker/app.Dockerfile`) cho ba service: `migrate` chạy migration rồi thoát, `api`, `web`.
- `migrate` và `api` nhận mật khẩu từ OpenBao qua Agent riêng (`agent-migrate`, `agent-api`), không qua biến môi trường (mục 5).
- Mở http://localhost:8080 (nginx). Kiểm tra http://localhost:8080/api/health.
- `api` và `web` không mở cổng ra máy: chỉ đi qua nginx, giống VPS (ADR-0004).
- Không chạy cùng lúc với `pnpm dev`.
- Tắt: `docker compose --profile full down`.

## 4. Thao tác thường gặp

| Việc | Lệnh |
|---|---|
| Xem trạng thái | `docker compose ps` |
| Xem log | `docker compose logs -f postgres` (hoặc `api`, `web`, `migrate` với `--profile full`) |
| Mở psql | `docker compose exec postgres psql -U postgres -d bookshelf` |
| Chạy kiểm thử đầu-cuối | Cài trình duyệt một lần: `pnpm --filter @bookshelf/e2e exec playwright install chromium`; rồi `pnpm build` và `pnpm test:e2e` (tự chạy api và web đã build; nếu `pnpm dev` đang chạy, Playwright dùng luôn web và api đó) |
| Xem thư viện component (Storybook) | `pnpm --filter @bookshelf/web storybook`, mở http://localhost:6006 |
| Dừng, giữ dữ liệu | `docker compose down` |
| Xóa sạch cơ sở dữ liệu và kho secret, tạo lại từ đầu | `docker compose down -v`, rồi `docker compose up -d` và chạy lại migration |
| Đổi mật khẩu cơ sở dữ liệu ở máy mình | Sao chép `.env.example` ở thư mục gốc thành `.env`, sửa, sửa `apps/api/.env` cho khớp, rồi xóa sạch và tạo lại như dòng trên (OpenBao chỉ nhận mật khẩu lần đầu, mục 5) |

Mật khẩu trong `compose.yaml`, `.env.example` và `apps/api/.env.example` là mật khẩu dùng thử của máy phát triển, không dùng ở môi trường nào khác (NFR-05-12).

## 5. Secret và OpenBao

Docker Compose giả lập một hệ thống quản lý secret như môi trường thật ([ADR-0006](../architecture/adr/0006-dev-secret-management.md)). Không container nào nhận mật khẩu qua biến môi trường; mỗi dịch vụ chỉ đọc được secret của mình.

**Mỗi lần `docker compose up`:**

1. `openbao-keygen` tạo khóa unseal trong `.secrets/openbao/` nếu chưa có.
2. `openbao` khởi động ở server mode, dữ liệu trong volume `openbao-data`, tự unseal bằng khóa trên. Lần đầu (volume rỗng), nó tự khởi tạo theo `infra/docker/openbao/config.hcl`: bật KV, auth, tạo policy, role và tài khoản `admin`; root token dùng xong bị thu hồi, không ai giữ.
3. `openbao-admin` đóng vai quản trị viên: đăng nhập `admin`, ghi mật khẩu từ `.env` (hoặc mặc định) vào `secret/bookshelf/postgres`, `migrator`, `app` **nếu chưa có**, rồi cấp cho mỗi dịch vụ một secret ID dùng một lần trong `.secrets/approle/`.
4. Mỗi Agent (`agent-postgres`; thêm `agent-migrate`, `agent-api` với profile `full`) đăng nhập bằng AppRole của dịch vụ mình, ghi tệp mật khẩu vào `.secrets/<dịch vụ>/`, rồi thoát.
5. Dịch vụ thấy đúng thư mục của mình ở `/run/secrets/<dịch vụ>/` (Compose `secrets:`).

| Danh tính | Đọc được |
|---|---|
| `admin` (userpass) | Ghi, đọc mọi secret trong `secret/bookshelf/`; cấp secret ID cho ba role dưới. Không sửa policy, auth, audit |
| `bookshelf-postgres` (AppRole) | `postgres`, `migrator`, `app` (container PostgreSQL tạo hai tài khoản) |
| `bookshelf-migrate` (AppRole) | `migrator` |
| `bookshelf-api` (AppRole) | `app` |

`pnpm dev` không dùng OpenBao: api vẫn đọc `apps/api/.env`.

| Việc | Lệnh |
|---|---|
| Đọc một secret bằng tài khoản `admin` | `docker compose exec openbao sh -c 'export BAO_ADDR=http://127.0.0.1:8200; BAO_TOKEN=$(bao login -method=userpass -token-only -no-store username=admin password=admin) bao kv get -mount=secret bookshelf/app'` |
| Xem lịch sử version của một secret | Giao diện: `secret/` → `bookshelf/` → `app` → **Version History**. Lệnh: như dòng trên, thay `bao kv get` bằng `bao kv metadata get -mount=secret bookshelf/app`; đọc giá trị cũ bằng `bao kv get -mount=secret -version=1 bookshelf/app` |
| Xem audit log | `docker compose exec openbao sh -c 'tail -f /openbao/logs/audit.log'` |
| Tìm ai đã đọc, ghi một secret | `docker compose exec openbao sh -c 'grep "\"path\":\"secret/data/bookshelf/app\"" /openbao/logs/audit.log'` |
| Xem trạng thái kho | `docker compose exec openbao bao status -address=http://127.0.0.1:8200` |
| Áp dụng thay đổi trong `config.hcl` (policy, role) | Phần `initialize` chỉ chạy một lần: `docker compose down -v` rồi `docker compose up -d` |

Theo dõi thay đổi của secret ở OpenBao, không ở `.secrets/` (tệp trong đó chỉ là bản Agent ghi ra):

- **Lịch sử version** (KV v2): mỗi lần ghi tạo một version mới, giữ version cũ. Cho biết secret nào đổi, lúc nào, giá trị từng version; không cho biết ai đổi.
- **Audit log** (`audit "file"` trong `config.hcl`): mỗi dòng là một bản ghi JSON, mỗi request có một dòng `request` và một dòng `response`. Trường `auth.display_name` cho biết ai (`userpass-admin` là quản trị viên, `approle` là Agent), `request.operation` và `request.path` cho biết làm gì với secret nào, `error` có khi bị từ chối. Giá trị bí mật được băm HMAC, không đọc được từ log.

Hai thứ này mất khi xóa volume (`openbao-data`, `openbao-logs`), ví dụ bằng `docker compose down -v`. Lệnh trong Git Bash phải bọc trong `sh -c '...'` như trên; nếu không, Git Bash đổi `/openbao/...` thành đường dẫn Windows.

`.secrets/` có trong `.gitignore` và `.dockerignore`. Giữ `.secrets/openbao/unseal.key` cùng volume `openbao-data`: mất khóa thì kho không mở được.

## 6. Xử lý sự cố

| Hiện tượng | Nguyên nhân thường gặp | Cách xử lý |
|---|---|---|
| `port is already allocated` khi `docker compose up` | Máy đã có PostgreSQL hoặc dịch vụ khác chiếm cổng | Tắt dịch vụ đó, hoặc đổi cổng bên trái trong `compose.yaml` ở máy mình (không commit) |
| Migration báo `password authentication failed` | Volume cũ tạo bằng mật khẩu khác | `docker compose down -v` rồi tạo lại |
| `/api/health` trả 502 `UPSTREAM_UNAVAILABLE` | api chưa chạy hoặc lỗi khi khởi động | Xem log của `pnpm dev` (hoặc `docker compose logs api`) |
| `pnpm install` cảnh báo `Unsupported engine` | Node.js không phải bản 26 | `nvm use 26` |
| `openbao` không lên healthy, log báo lỗi unseal hoặc giải mã | Volume `openbao-data` tạo bằng khóa khác với `.secrets/openbao/unseal.key` (đã xóa `.secrets` mà giữ volume) | `docker compose down -v`, xóa thư mục `.secrets`, rồi `docker compose up -d` |
| `openbao` thoát ngay lần đầu, log có `failed to initialize` | Lỗi trong khối `initialize` của `config.hcl` | Sửa `config.hcl`, `docker compose down -v`, rồi `docker compose up -d` |
| `postgres`, `migrate` hoặc `api` không khởi động vì `openbao-admin` hay `agent-*` lỗi | OpenBao chưa sẵn sàng, sai mật khẩu `admin`, hoặc secret ID đã dùng/hết hạn | Xem `docker compose logs openbao-admin agent-postgres`; chạy lại `docker compose up -d` để cấp secret ID mới |
| Đổi mật khẩu trong `.env` nhưng không có tác dụng | OpenBao và PostgreSQL chỉ nhận mật khẩu lần đầu | `docker compose down -v` rồi `docker compose up -d` |
| Script `.sh` báo lỗi `\r` trong container | Git trên Windows đổi xuống dòng sang CRLF | Repo ép LF qua `.gitattributes`; clone lại, hoặc `git add --renormalize .` |

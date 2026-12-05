# Cài đặt môi trường phát triển

- **Mục tiêu:** người chưa từng chạy dự án dựng được toàn bộ hệ thống trên máy cá nhân trong vòng 30 phút (NFR-06-05).
- **Liên quan:** [ADR-0001](../architecture/adr/0001-tech-stack.md) (Docker chỉ dùng khi phát triển), [ADR-0004](../architecture/adr/0004-nextjs-gateway.md) (Next.js là cổng duy nhất tới API), [overview](../architecture/overview.md) mục 13, [database.md](../architecture/database.md) mục 6 (tài khoản cơ sở dữ liệu).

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

# 1. OpenBao, PostgreSQL và Mailpit. secrets-init đưa mật khẩu vào OpenBao rồi
#    đọc ra .secrets/database/ cho PostgreSQL (mục 4). Lần đầu, container
#    PostgreSQL tạo hai tài khoản và cơ sở dữ liệu bằng
#    infra/database/create-database.sql (dùng chung với CI và VPS)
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
- http://localhost:8200: giao diện OpenBao, đăng nhập bằng token `dev-root`. Mật khẩu cơ sở dữ liệu nằm ở `secret/bookshelf/database`.
- `pnpm test`: kiểm thử của cả ba gói; kiểm thử tích hợp (`*.integration.spec.ts`) chạy được vì PostgreSQL đang chạy. Các lệnh kiểm thử khác: [Kế hoạch kiểm thử](../testing/test-plan.md) mục 7.

## 3. Cách chạy đầy đủ

```bash
docker compose --profile full up -d --build
```

- Build một image chung (`infra/docker/app.Dockerfile`) cho ba service: `migrate` chạy migration rồi thoát, `api`, `web`.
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
| Xóa sạch cơ sở dữ liệu và tạo lại từ đầu | `docker compose down -v`, rồi `docker compose up -d` và chạy lại migration |
| Đổi mật khẩu cơ sở dữ liệu ở máy mình | Sao chép `.env.example` ở thư mục gốc thành `.env`, sửa, sửa `apps/api/.env` cho khớp, rồi xóa sạch và tạo lại như dòng trên |
| Đọc secret trong OpenBao | `docker compose exec openbao bao kv get -address=http://127.0.0.1:8200 -mount=secret bookshelf/database` |

Mật khẩu trong `compose.yaml`, `.env.example` và `apps/api/.env.example` là mật khẩu dùng thử của máy phát triển, không dùng ở môi trường nào khác (NFR-05-12).

**Mật khẩu đi qua OpenBao thế nào.** Service `postgres` không nhận mật khẩu qua biến môi trường mà qua Compose secret `database`:

1. `openbao` chạy ở dev mode: dữ liệu chỉ nằm trong bộ nhớ, mất khi container dừng.
2. Mỗi lần `docker compose up`, `secrets-init` đóng hai vai. Vai quản trị viên: ghi mật khẩu từ `.env` (hoặc giá trị mặc định) vào `secret/bookshelf/database`. Vai bước triển khai: đọc lại từng mật khẩu ra một tệp trong `.secrets/database/` (có trong `.gitignore`), rồi thoát.
3. `postgres` thấy thư mục đó ở `/run/secrets/database/`. Image đọc mật khẩu superuser qua `POSTGRES_PASSWORD_FILE`; `infra/docker/postgres-init.sh` đọc mật khẩu của hai tài khoản.

API và migration vẫn lấy mật khẩu từ biến môi trường (`apps/api/.env`, `DATABASE_URL` trong `compose.yaml`), chưa đọc từ OpenBao.

## 5. Xử lý sự cố

| Hiện tượng | Nguyên nhân thường gặp | Cách xử lý |
|---|---|---|
| `port is already allocated` khi `docker compose up` | Máy đã có PostgreSQL hoặc dịch vụ khác chiếm cổng | Tắt dịch vụ đó, hoặc đổi cổng bên trái trong `compose.yaml` ở máy mình (không commit) |
| Migration báo `password authentication failed` | Volume cũ tạo bằng mật khẩu khác | `docker compose down -v` rồi tạo lại |
| `/api/health` trả 502 `UPSTREAM_UNAVAILABLE` | api chưa chạy hoặc lỗi khi khởi động | Xem log của `pnpm dev` (hoặc `docker compose logs api`) |
| `pnpm install` cảnh báo `Unsupported engine` | Node.js không phải bản 26 | `nvm use 26` |
| `postgres` không khởi động vì `secrets-init` lỗi | OpenBao chưa sẵn sàng, hoặc không ghi được vào `.secrets/database` | Xem `docker compose logs secrets-init`; xóa thư mục `.secrets` rồi `docker compose up -d` |
| Script `.sh` báo lỗi `\r` trong container | Git trên Windows đổi xuống dòng sang CRLF | Repo ép LF qua `.gitattributes`; clone lại, hoặc `git add --renormalize .` |

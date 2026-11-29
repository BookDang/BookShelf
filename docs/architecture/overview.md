# Kiến trúc tổng thể — BookShelf

- **Trạng thái:** Đã thống nhất (cập nhật khi kiến trúc thay đổi)
- **Issue:** #13
- **Dựa trên:** [ADR-0001 — Bộ công nghệ](adr/0001-tech-stack.md), [ADR-0002 — ORM và migration](adr/0002-orm.md)

Tài liệu mô tả cách các thành phần của hệ thống được ghép với nhau: cấu trúc mã nguồn, đường đi của một yêu cầu, cách chia module backend, xác thực, tác vụ nền và triển khai. Các quyết định chọn công nghệ nằm trong ADR; tài liệu này không lặp lại lý do chọn.

## 1. Tổng quan hệ thống

```mermaid
flowchart LR
  admin([Quản trị viên]) --> browser
  librarian([Thủ thư]) --> browser
  member([Độc giả]) --> browser
  browser[Trình duyệt] -- HTTPS --> nginx

  subgraph VPS
    nginx[nginx<br/>HTTPS, định tuyến]
    web[apps/web<br/>Next.js]
    api[apps/api<br/>NestJS]
    db[(PostgreSQL 18)]
    cli[CLI vận hành]
    nginx -- "/" --> web
    nginx -- "/api" --> api
    web -- "gọi API phía máy chủ" --> api
    api --> db
    cli --> db
  end

  operator([Người vận hành]) -- SSH --> cli
  api -- SMTP --> mail[Dịch vụ gửi email]
  mail --> inbox([Hộp thư người dùng])
```

- Người dùng chỉ giao tiếp với **một tên miền** qua HTTPS. nginx chuyển `/api` tới NestJS, mọi đường dẫn khác tới Next.js.
- Chỉ NestJS (và CLI vận hành) truy cập cơ sở dữ liệu. Next.js không kết nối thẳng tới PostgreSQL.
- Email (kích hoạt tài khoản, khôi phục mật khẩu) gửi từ NestJS qua SMTP tới dịch vụ bên ngoài (ADR-0001).

## 2. Cấu trúc mã nguồn

Một repo (monorepo, pnpm workspace) gồm ba gói:

```
bookshelf/
├── apps/
│   ├── web/                    # Next.js — giao diện nhân viên và độc giả
│   └── api/                    # NestJS — API, nghiệp vụ, tác vụ nền, CLI
│       └── src/
│           ├── common/         # Dùng chung: kiểm tra quyền, nhật ký kiểm toán, xử lý lỗi, phân trang
│           ├── database/       # Cấu hình TypeORM, migration
│           ├── mail/           # Gửi email qua SMTP, hàng đợi gửi (outbox)
│           ├── auth/           # Module nghiệp vụ (mục 4)
│           ├── catalog/
│           ├── inventory/
│           ├── members/
│           ├── loans/
│           ├── policies/
│           ├── search/
│           ├── reports/
│           ├── jobs/           # Lịch chạy tác vụ nền
│           └── cli/            # Lệnh dành cho người vận hành
├── packages/
│   └── shared/                 # Kiểu dữ liệu, schema kiểm tra đầu vào, hằng số dùng chung
└── docs/
```

**Quy tắc:**

| Quy tắc | Lý do |
|---|---|
| `apps/web` và `apps/api` **không import lẫn nhau**; chỉ dùng chung qua `packages/shared` | Hai ứng dụng triển khai và chạy độc lập |
| `packages/shared` chỉ chứa TypeScript thuần: kiểu dữ liệu của request và response, schema kiểm tra đầu vào, hằng số trạng thái, hàm tiện ích không phụ thuộc môi trường. Không phụ thuộc NestJS, Next.js hay TypeORM | Dùng được ở cả trình duyệt, máy chủ Next.js và NestJS |
| Entity TypeORM chỉ nằm trong `apps/api` | Cấu trúc bảng là chi tiết nội bộ của backend; frontend chỉ biết kiểu dữ liệu của API |
| **Schema kiểm tra đầu vào viết bằng Zod trong `packages/shared`**: Next.js dùng để kiểm tra form, NestJS dùng trong pipe kiểm tra đầu vào | Một quy tắc kiểm tra, dùng ở cả hai phía (GEN-01); thông báo lỗi tiếng Việt thống nhất (GEN-03) |

**Bên trong một module nghiệp vụ** (ví dụ `loans/`):

```
loans/
├── loans.module.ts
├── loans.controller.ts         # Nhận request, gọi service; không chứa nghiệp vụ
├── loans.service.ts            # Nghiệp vụ, giao dịch, khóa dòng
├── entities/                   # Entity TypeORM của module
└── loans.service.spec.ts       # Kiểm thử
```

Chi tiết cấu hình công cụ (tsconfig, ESLint, script) được hiện thực trong #16.

## 3. Đường đi của một yêu cầu

**Định tuyến tại nginx:**

| Đường dẫn | Chuyển tới | Ghi chú |
|---|---|---|
| `/api/*` | NestJS, `127.0.0.1:4000` | NestJS đặt tiền tố chung `api` (`setGlobalPrefix("api")`) |
| Mọi đường dẫn khác | Next.js, `127.0.0.1:3000` | |

- nginx kết thúc HTTPS, chuyển HTTP sang HTTPS (NFR-05-06) và gửi kèm `X-Forwarded-For`, `X-Forwarded-Proto`; NestJS bật chế độ tin proxy để lấy đúng địa chỉ IP người dùng (cần cho chống dò mật khẩu, NFR-05-03).
- Next.js và NestJS chỉ lắng nghe trên `127.0.0.1`, không mở ra ngoài.

**Hai cách giao diện gọi API:**

| Nơi gọi | Cách gọi |
|---|---|
| Trình duyệt (component phía client) | Gọi đường dẫn tương đối `/api/...`; trình duyệt tự gửi cookie phiên đăng nhập vì cùng tên miền |
| Máy chủ Next.js (server component, route handler) | Gọi thẳng `http://127.0.0.1:4000/api/...` (không vòng qua nginx), **chuyển tiếp header `Cookie`** của request gốc để NestJS nhận diện người dùng |

## 4. Module backend

| Module | Phạm vi | Yêu cầu | Bảng chính |
|---|---|---|---|
| `auth` | Tài khoản, vai trò, phiên đăng nhập, kích hoạt, khôi phục mật khẩu, khóa tài khoản | FR-01 | tài khoản, phiên, liên kết kích hoạt và khôi phục |
| `catalog` | Đầu sách, tác giả, thể loại, nhà xuất bản | FR-02 | đầu sách, tác giả, thể loại, nhà xuất bản |
| `inventory` | Bản sách, vị trí, trạng thái bản sách và lịch sử trạng thái | FR-03 | bản sách, vị trí, lịch sử trạng thái |
| `members` | Hồ sơ độc giả, trạng thái thành viên, liên kết với tài khoản độc giả | FR-04 | hồ sơ độc giả |
| `loans` | Phiếu mượn, lượt mượn, trả sách, quá hạn, hủy và chuyển phiếu | FR-05, FR-06 | phiếu mượn, lượt mượn |
| `policies` | Chính sách mượn trả và lịch sử thay đổi | FR-09 | chính sách |
| `search` | Tra cứu sách (chỉ đọc) | FR-07 | — |
| `reports` | Báo cáo, thống kê (chỉ đọc) | FR-08 | — |
| `common` | Kiểm tra quyền, nhật ký kiểm toán, xử lý lỗi, phân trang, idempotency | NFR-05-07, NFR-05-08, GEN | nhật ký kiểm toán |
| `mail` | Gửi email qua SMTP, hàng đợi gửi | CON-03, NFR-04-05 | hàng đợi email |

**Quan hệ phụ thuộc:**

```mermaid
flowchart TD
  loans --> inventory
  loans --> members
  loans --> policies
  inventory --> catalog
  members --> auth
  auth --> mail
  search -. chỉ đọc .-> catalog
  search -. chỉ đọc .-> inventory
  reports -. chỉ đọc .-> loans
  reports -. chỉ đọc .-> inventory
  reports -. chỉ đọc .-> members
```

Mọi module đều dùng `common`; không vẽ để sơ đồ gọn.

**Quy tắc giữa các module:**

1. **Ghi dữ liệu của module khác chỉ qua service của module đó**, không dùng thẳng repository của module khác. Ví dụ `loans` đổi trạng thái bản sách qua `InventoryService`, để quy tắc chuyển trạng thái (BR-03-12) chỉ nằm ở một nơi.
2. **Thao tác nhiều module trong một giao dịch:** service của module chủ trì mở giao dịch và truyền `EntityManager` vào các phương thức của service khác. Ví dụ khi mượn sách, `LoansService` mở giao dịch rồi gọi `inventoryService.markOnLoan(manager, copyIds)`; việc khóa dòng và cập nhật nằm cùng một giao dịch (NFR-04-03, ADR-0002).
3. **Module chỉ đọc** (`search`, `reports`) được truy vấn trực tiếp bảng của module khác bằng QueryBuilder để tối ưu hiệu năng, nhưng **không bao giờ ghi**.
4. **Không có phụ thuộc vòng.** Nếu hai module cần nhau, tách phần chung ra hoặc đảo chiều phụ thuộc.
5. Module chỉ export service cần dùng ở nơi khác, không export repository (ADR-0002).

## 5. Thành phần dùng chung

| Thành phần | Cách làm | Yêu cầu |
|---|---|---|
| **Kiểm tra quyền** | Guard toàn cục kiểm tra phiên đăng nhập cho **mọi** route; route công khai phải gắn rõ `@Public()` (đăng nhập, kích hoạt, khôi phục mật khẩu, kiểm tra tình trạng). Guard thứ hai kiểm tra vai trò theo `@Roles(...)`. Quyền theo chủ sở hữu (độc giả chỉ xem dữ liệu của mình) kiểm tra trong service | NFR-05-07, BR-01-03, BR-04-07, GEN-04, GEN-05 |
| **Nhật ký kiểm toán** | `AuditService.record(manager, { actor, action, entity, before, after })` gọi **tường minh** trong cùng giao dịch với thao tác nghiệp vụ, để thao tác và nhật ký cùng thành công hoặc cùng thất bại. Không dùng subscriber của TypeORM vì subscriber không biết người thực hiện (không thể request-scoped). Tài khoản cơ sở dữ liệu của ứng dụng không có quyền `UPDATE`, `DELETE` trên bảng nhật ký | NFR-05-08 |
| **Kiểm tra đầu vào** | Pipe toàn cục kiểm tra request bằng schema Zod từ `packages/shared` | GEN-01, GEN-02, GEN-03 |
| **Xử lý lỗi** | Exception filter toàn cục chuyển mọi lỗi sang định dạng chung; lỗi `23505` (trùng) và `40P01` (deadlock) của PostgreSQL thành thông báo nghiệp vụ; không lộ thông tin kỹ thuật | NFR-07-03, ADR-0002. Định dạng chi tiết trong #15 |
| **Chống gửi trùng** | Thao tác mượn, trả, hủy, chuyển phiếu nhận header `Idempotency-Key`; kết quả lưu lại để yêu cầu lặp trả về cùng kết quả | NFR-04-02. Chi tiết trong #15 |
| **Chống ghi đè khi sửa đồng thời** | Cột phiên bản (`@VersionColumn`) cho các đối tượng được sửa qua form; request cập nhật gửi kèm phiên bản đang xem | GEN-06 |
| **Thời gian** | Lưu `timestamptz` (UTC). Tính ngày nghiệp vụ (hạn trả, số ngày quá hạn, báo cáo theo ngày) theo múi giờ `Asia/Ho_Chi_Minh` bằng một hàm dùng chung trong `packages/shared` | NFR-10-04, BR-05-07, BR-06-05, BP-12 |
| **Nhật ký ứng dụng** | Log dạng JSON, mỗi request có mã định danh; không ghi mật khẩu, mã phiên, mã liên kết | NFR-09-01, NFR-09-02 |
| **Kiểm tra tình trạng** | `GET /api/health` kiểm tra ứng dụng và kết nối PostgreSQL | NFR-09-03 |

## 6. Xác thực và phiên đăng nhập

```mermaid
sequenceDiagram
  actor U as Người dùng
  participant W as Next.js
  participant A as NestJS
  participant D as PostgreSQL
  U->>W: Mở trang đăng nhập, nhập email và mật khẩu
  W->>A: POST /api/auth/login
  A->>D: Đọc tài khoản, kiểm tra trạng thái và số lần sai
  A->>A: So khớp mật khẩu (Argon2id)
  A->>D: Tạo phiên (lưu mã băm của token)
  A-->>W: Set-Cookie: sid=... HttpOnly, Secure, SameSite=Lax
  W-->>U: Chuyển tới trang theo vai trò
  Note over U,A: Các request sau: trình duyệt tự gửi cookie, guard của NestJS tra phiên
```

| Nội dung | Cách làm | Yêu cầu |
|---|---|---|
| Băm mật khẩu | Argon2id (thuộc danh sách khuyến nghị của OWASP) | NFR-05-01 |
| Phiên đăng nhập | Token ngẫu nhiên 256 bit; cơ sở dữ liệu chỉ lưu **mã băm** của token. Cookie `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/` | NFR-05-06 |
| Hết hạn phiên | Theo thời gian không hoạt động: 30 phút với nhân viên, 7 ngày với độc giả; cập nhật thời điểm hoạt động gần nhất khi có request | NFR-05-04 |
| Hủy phiên | Khi đăng xuất, đổi mật khẩu, khóa tài khoản, đổi email | FR-01-02, FR-01-03, FR-01-07, BR-01-14 |
| Chống dò mật khẩu | Đếm số lần sai trong cơ sở dữ liệu; 5 lần trong 15 phút thì chặn 15 phút | NFR-05-03 |
| Liên kết kích hoạt, khôi phục | Token ngẫu nhiên, lưu mã băm, dùng một lần; hết hạn sau 72 giờ (kích hoạt) và 30 phút (khôi phục); liên kết mới hoặc đổi email làm vô hiệu liên kết cũ | NFR-05-05, BR-01-11, BR-01-14 |
| Chống CSRF | Cookie `SameSite=Lax` và NestJS kiểm tra header `Origin` của mọi request thay đổi dữ liệu phải trùng tên miền hệ thống | NFR-05 |
| Bảo vệ trang ở Next.js | Middleware chuyển người chưa đăng nhập về trang đăng nhập; quyền thật sự luôn do NestJS kiểm tra | GEN-04 |

## 7. Tác vụ nền

Tác vụ nền chạy **trong tiến trình NestJS** bằng `@nestjs/schedule`, không cần dịch vụ hàng đợi riêng.

| Tác vụ | Lịch | Cách làm | Yêu cầu |
|---|---|---|---|
| Gửi email | Mỗi 30 giây | Thao tác nghiệp vụ không gửi email trực tiếp mà ghi một dòng vào bảng **hàng đợi email (outbox)** trong cùng giao dịch. Tác vụ nền lấy các email chưa gửi, gửi qua SMTP; lỗi thì thử lại tối đa 3 lần trong 30 phút rồi đánh dấu thất bại và ghi log | NFR-04-05, CON-03 |
| Đối soát số lượng | 02:00 hằng ngày (giờ UTC+7) | So khớp số bản sách `Đang mượn` với số lượt mượn đang hiệu lực; ghi log cảnh báo khi lệch | NFR-10-03 |

- **Lợi ích của outbox:** dịch vụ email lỗi không làm hỏng thao tác nghiệp vụ, và email không bị mất khi ứng dụng khởi động lại.
- **An toàn khi chạy nhiều tiến trình:** hàng đợi email lấy việc bằng `SELECT … FOR UPDATE SKIP LOCKED`; tác vụ theo lịch dùng advisory lock của PostgreSQL để chỉ một tiến trình chạy. Với quy mô hiện tại, một tiến trình NestJS là đủ, nhưng thiết kế không phụ thuộc vào điều đó.

## 8. Công cụ dòng lệnh cho người vận hành

| Lệnh | Mục đích | Ghi chú |
|---|---|---|
| Chạy migration | Áp dụng migration khi triển khai | TypeORM CLI (ADR-0002) |
| Khởi tạo quản trị viên đầu tiên | FR-01-14, BR-01-13 | Ứng dụng NestJS chạy không mở cổng (`NestFactory.createApplicationContext`), dùng lại `AuthService` và `mail`. Chỉ chạy khi chưa có quản trị viên Hoạt động; chỉ gửi liên kết qua email, **không in liên kết ra màn hình** |

Lệnh được chạy qua SSH trên VPS; không có giao diện web tương ứng (US-01-12).

## 9. Triển khai

### 9.1. Môi trường phát triển

- Docker Compose chạy **PostgreSQL 18 và Mailpit** (hứng email, xem qua giao diện web của Mailpit).
- `apps/web` và `apps/api` chạy trực tiếp trên máy bằng pnpm để tự tải lại khi sửa mã.
- Có chạy nginx trong Compose để mô phỏng định tuyến hay để Next.js chuyển tiếp `/api` khi phát triển: chốt trong #17.

### 9.2. Môi trường kiểm thử và môi trường thật

```mermaid
flowchart LR
  internet([Internet]) -- "443 HTTPS" --> nginx
  subgraph VPS ["VPS (cài trực tiếp, không Docker)"]
    nginx[nginx + chứng chỉ Let's Encrypt]
    subgraph pm ["Trình quản lý tiến trình"]
      web["Next.js<br/>127.0.0.1:3000"]
      api["NestJS<br/>127.0.0.1:4000"]
    end
    db[("PostgreSQL 18<br/>127.0.0.1:5432")]
    backup[Sao lưu hằng ngày]
    nginx --> web
    nginx --> api
    web --> api
    api --> db
    backup --> db
  end
  api -- SMTP --> mail[Dịch vụ gửi email]
  backup -- "mã hóa" --> offsite[(Kho lưu trữ tách biệt)]
  monitor[Dịch vụ theo dõi bên ngoài] -- "GET /api/health" --> nginx
```

- Chỉ mở cổng 80 (chuyển sang 443), 443 và SSH. PostgreSQL chỉ lắng nghe trên `127.0.0.1`.
- Next.js và NestJS chạy dưới trình quản lý tiến trình (systemd hoặc PM2, chốt trong #18), tự khởi động lại khi lỗi và khi máy chủ khởi động lại (NFR-03-02).
- Sao lưu PostgreSQL hằng ngày, mã hóa, đẩy sang kho lưu trữ tách khỏi VPS, giữ 30 ngày (NFR-11).
- Dịch vụ theo dõi bên ngoài gọi `/api/health` để cảnh báo khi hệ thống ngừng phản hồi (NFR-09-05).
- Môi trường kiểm thử và môi trường thật cài giống hệt nhau; đặt chung một VPS hay hai VPS riêng: chốt trong #18.

**Các bước triển khai:**

1. Build `apps/web` và `apps/api`.
2. Đưa bản build lên VPS.
3. Chạy migration bằng TypeORM CLI; nếu lỗi thì dừng, phiên bản đang chạy không bị ảnh hưởng (migration quay lui toàn bộ, ADR-0002).
4. Khởi động lại Next.js và NestJS qua trình quản lý tiến trình.
5. Kiểm tra `/api/health`.

## 10. Đối chiếu yêu cầu phi chức năng

| Yêu cầu | Mục |
|---|---|
| NFR-01 Hiệu năng | 3 (gọi API nội bộ từ máy chủ Next.js), 4 (module chỉ đọc truy vấn trực tiếp) |
| NFR-02 Khả năng mở rộng | 7 (tác vụ nền an toàn khi chạy nhiều tiến trình) |
| NFR-03 Tính sẵn sàng | 9.2 (trình quản lý tiến trình, theo dõi bên ngoài) |
| NFR-04 Độ tin cậy | 4 (giao dịch nhiều module), 5 (chống gửi trùng), 7 (outbox) |
| NFR-05 Bảo mật | 3, 5, 6 |
| NFR-09 Khả năng quan sát | 5 (log, kiểm tra tình trạng), 7 (đối soát), 9.2 (theo dõi) |
| NFR-10 Toàn vẹn dữ liệu | 4, 5 (nhật ký kiểm toán chỉ ghi thêm), 7 (đối soát) |
| NFR-11 Sao lưu, phục hồi | 9.2 |

## 11. Để lại cho các issue khác

| Nội dung | Issue |
|---|---|
| Quy tắc đặt tên bảng, cột; kiểu khóa chính; sơ đồ dữ liệu chi tiết | #14 |
| Định dạng lỗi, phân trang, idempotency, phiên bản trong API | #15 |
| Hiện thực cấu trúc monorepo, công cụ, CI | #16 |
| Docker Compose cho môi trường phát triển | #17 |
| Trình quản lý tiến trình, số lượng VPS, script cài đặt và triển khai | #18 |
| Thư viện giao diện | #19 |
| Công cụ và cách tổ chức kiểm thử | #20 |
| Nhà cung cấp email, tên miền | #21 |

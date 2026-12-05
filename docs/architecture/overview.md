# Kiến trúc hệ thống — BookShelf

- **Trạng thái:** Đã thống nhất (29/11/2026). Cập nhật tài liệu khi kiến trúc thay đổi; thay đổi lớn hoặc khó đảo ngược được ghi thành ADR
- **Issue:** #13
- **Dựa trên:** [ADR-0001 — Bộ công nghệ](adr/0001-tech-stack.md), [ADR-0002 — ORM và migration](adr/0002-orm.md), [ADR-0003 — TanStack Query và xử lý lỗi theo tầng](adr/0003-tanstack-query.md), [ADR-0004 — Next.js là cổng duy nhất](adr/0004-nextjs-gateway.md), [yêu cầu hệ thống](../requirements/)

Tài liệu xác định kiến trúc mà toàn bộ mã nguồn BookShelf phải tuân theo. **Mục 1 nêu kiến trúc được áp dụng**; các mục sau triển khai chi tiết theo đúng các lựa chọn đó. Lý do chọn công nghệ nằm trong ADR và không lặp lại ở đây.

## 1. Kiến trúc áp dụng

BookShelf áp dụng kiến trúc **Monolith mô-đun (Modular Monolith)** theo mô hình **client–server**, triển khai trên **một máy chủ**:

- Hệ thống gồm **hai ứng dụng**: giao diện web (`apps/web`, Next.js) và API (`apps/api`, NestJS), dùng chung **một cơ sở dữ liệu** PostgreSQL.
- **Toàn bộ nghiệp vụ nằm trong API**, chia thành các **module theo nghiệp vụ**; mỗi module tổ chức theo **kiến trúc phân lớp**.
- **Giao diện web không chứa nghiệp vụ**; được chia thành các **module giao diện theo nghiệp vụ** (feature-based), tương ứng với module của API.

| Phạm vi | Kiến trúc và mẫu áp dụng | Quy tắc bắt buộc |
|---|---|---|
| Toàn hệ thống | **Monolith mô-đun**, client–server, một máy chủ | Một API duy nhất chứa nghiệp vụ; không tách dịch vụ riêng (microservice) |
| Backend | **Module theo nghiệp vụ** + **kiến trúc phân lớp** trong mỗi module: Controller → Service → Repository/Entity | Mục 5 |
| Frontend | **Module giao diện theo nghiệp vụ** (feature-based) trên Next.js App Router; Server Component để đọc, Client Component để tương tác. Component giao diện tổ chức theo **Atomic Design** (atoms → molecules → organisms → templates → pages) | Mục 6 |
| Giao tiếp | **REST/JSON** qua HTTPS, cùng một tên miền sau **reverse proxy** (nginx); xác thực bằng **phiên đăng nhập lưu ở máy chủ** và cookie | Mục 8 |
| Dữ liệu | **Một cơ sở dữ liệu dùng chung, mỗi bảng thuộc về đúng một module**; ràng buộc nghiệp vụ quan trọng được cơ sở dữ liệu chặn thêm một lớp | Mục 7 |
| Nhất quán dữ liệu | **Giao dịch + khóa dòng bi quan** (pessimistic locking) cho mượn trả; **khóa lạc quan** (cột phiên bản) khi sửa qua form; **idempotency key** chống gửi trùng | Mục 5.4, 9 |
| Tác vụ nền | **Transactional Outbox** cho email; tác vụ theo lịch chạy trong tiến trình API | Mục 11 |
| Thành phần dùng chung | **Dependency Injection**, **Guard / Pipe / Exception Filter** của NestJS; **Repository** của TypeORM | Mục 5.4 |

### 1.1. Sơ đồ kiến trúc

```mermaid
flowchart TB
  B["Trình duyệt"] -- HTTPS --> N["nginx — HTTPS"]
  N -- "mọi request" --> W
  subgraph W["apps/web — Next.js: giao diện, cổng duy nhất tới API, không chứa nghiệp vụ"]
    W1["app/ — định tuyến, trang; app/api/[...path] — chuyển tiếp mỏng"] --> W2["features/ — module giao diện<br/>api (SDK), model, hooks, components, screens"] --> W3["lib/api — serverHttp, browserHttp; upstream.server dùng chung với chuyển tiếp"]
  end
  W3 -- "REST/JSON, 127.0.0.1" --> A
  subgraph A["apps/api — NestJS: Monolith mô-đun"]
    A0["Dùng chung: guard, pipe, filter, nhật ký kiểm toán"]
    A1["Controller"] --> A2["Service — nghiệp vụ, giao dịch"] --> A3["Repository / Entity — TypeORM"]
  end
  A3 --> D[("PostgreSQL 18")]
```

### 1.2. Nguyên tắc kiến trúc

| # | Nguyên tắc | Hệ quả khi viết mã |
|---|---|---|
| P1 | **API là nơi duy nhất chứa nghiệp vụ và kiểm tra quyền** | Giao diện chỉ hiển thị và gửi yêu cầu; mọi quy tắc trong Business Rules được hiện thực ở Service của API |
| P2 | **Mỗi dữ liệu có đúng một module sở hữu** | Chỉ module sở hữu được ghi dữ liệu đó; module khác gọi qua Service (mục 5.3) |
| P3 | **Bảo vệ hai lớp** cho ràng buộc quan trọng | Service kiểm tra trước; cơ sở dữ liệu chặn bằng ràng buộc (duy nhất, partial index, khóa ngoại, `CHECK`) |
| P4 | **Giao dịch tường minh** cho nghiệp vụ nhiều bước | Service mở giao dịch; mọi thay đổi và nhật ký kiểm toán của thao tác nằm trong cùng giao dịch |
| P5 | **Mặc định từ chối** | Mọi API cần đăng nhập, trừ route được đánh dấu công khai rõ ràng |
| P6 | **Một nguồn sự thật cho kiểu dữ liệu và quy tắc kiểm tra đầu vào** | Định nghĩa một lần trong `packages/shared`, dùng ở cả web và API |
| P7 | **Đơn giản trước, tách sau** | Không thêm thành phần hạ tầng (hàng đợi, cache, dịch vụ riêng) khi chưa có nhu cầu đo được |

### 1.3. Không áp dụng

| Kiến trúc hoặc kỹ thuật | Lý do không áp dụng |
|---|---|
| Microservices | Một người phát triển, 1 máy chủ, 200 người dùng đồng thời: chi phí vận hành nhiều dịch vụ lớn hơn lợi ích. Monolith mô-đun giữ ranh giới rõ để tách sau nếu cần |
| Kiến trúc lục giác / Clean Architecture đầy đủ | Thêm nhiều lớp trừu tượng (port, adapter, use case) không cần thiết với một cơ sở dữ liệu và một ORM; phân lớp trong module là đủ |
| CQRS, Event Sourcing | Nghiệp vụ là thao tác ghi đọc trực tiếp; module chỉ đọc (`search`, `reports`) đã tách phần đọc ở mức cần thiết |
| Message broker (RabbitMQ, Kafka…) | Tác vụ nền ít và đơn giản; bảng outbox trong PostgreSQL đáp ứng được |
| Máy chủ cache (Redis…) | Quy mô dữ liệu và người dùng nhỏ; PostgreSQL có index phù hợp đáp ứng mục tiêu hiệu năng |
| Server Actions, lớp BFF có nghiệp vụ trong Next.js | Tạo thêm một nơi chứa nghiệp vụ và cần bảo vệ (trái nguyên tắc P1). Next.js chỉ **chuyển tiếp mỏng** `/api/*` tới NestJS, không đọc hay sửa nội dung (ADR-0004) |
| GraphQL | Một giao diện duy nhất, REST đơn giản hơn và đủ dùng |
| Đánh phiên bản API (`/api/v1`) | API chỉ phục vụ giao diện của chính hệ thống, triển khai cùng lúc; thêm khi có ứng dụng bên ngoài |

## 2. Bối cảnh hệ thống

```mermaid
flowchart LR
  admin([Quản trị viên]) --> sys
  librarian([Thủ thư]) --> sys
  member([Độc giả]) --> sys
  operator([Người vận hành]) -- "SSH, dòng lệnh" --> sys
  sys["BookShelf"] -- SMTP --> mail["Dịch vụ gửi email"]
  mail --> inbox([Hộp thư người dùng])
  sys -- "sao lưu mã hóa" --> storage[("Kho lưu trữ sao lưu")]
  monitor["Dịch vụ theo dõi"] -- "GET /api/health" --> sys
```

| Bên ngoài | Quan hệ với hệ thống |
|---|---|
| Quản trị viên, thủ thư, độc giả | Dùng hệ thống qua trình duyệt, theo vai trò (BR mục 2.2) |
| Người vận hành | Triển khai, chạy migration, khởi tạo quản trị viên đầu tiên qua SSH; không phải vai trò trong ứng dụng |
| Dịch vụ gửi email | Nhận email kích hoạt và khôi phục mật khẩu qua SMTP (ADR-0001; nhà cung cấp chốt trong #21) |
| Kho lưu trữ sao lưu | Nhận bản sao lưu mã hóa, tách khỏi VPS (NFR-11-03) |
| Dịch vụ theo dõi | Kiểm tra tình trạng hệ thống định kỳ, cảnh báo khi ngừng phản hồi (NFR-09-05) |

## 3. Các thành phần chạy

| Thành phần | Công nghệ | Trách nhiệm | Lắng nghe |
|---|---|---|---|
| Reverse proxy | nginx | HTTPS, chuyển HTTP sang HTTPS, chuyển request tới Next.js (chỉ phục vụ trực tiếp tệp ảnh bìa tĩnh — mục 7.2; không định tuyến tới NestJS), header bảo mật, giới hạn tần suất | `80`, `443` (công khai) |
| Ứng dụng web | Next.js 16 (`output: "standalone"`) | Render giao diện; **cổng duy nhất tới API**: chuyển tiếp mỏng `/api/*` tới NestJS (ADR-0004) | `127.0.0.1:3000` |
| API | NestJS 12 | Nghiệp vụ, kiểm tra quyền, tác vụ nền; chỉ nhận request từ Next.js | `127.0.0.1:4000` |
| Cơ sở dữ liệu | PostgreSQL 18 | Lưu trữ dữ liệu | `127.0.0.1:5432` |
| Công cụ dòng lệnh | NestJS (không mở cổng), TypeORM CLI | Migration, khởi tạo quản trị viên đầu tiên | — |
| Sao lưu | `pg_dump` theo lịch | Sao lưu hằng ngày, mã hóa, đẩy ra ngoài | — |

```mermaid
flowchart LR
  internet([Internet]) -- "443" --> nginx
  subgraph VPS
    nginx["nginx"]
    web["Next.js :3000"]
    api["NestJS :4000<br/>+ tác vụ nền"]
    db[("PostgreSQL :5432")]
    cli["Công cụ dòng lệnh"]
    backup["Sao lưu"]
    nginx -- "mọi request" --> web
    web -- "chuyển tiếp /api/*,<br/>Server Component gọi API" --> api
    api --> db
    cli --> db
    backup --> db
  end
  api -- SMTP --> mail["Dịch vụ email"]
```

Chỉ nginx mở ra Internet. Trình duyệt không bao giờ gọi thẳng NestJS: mọi request đi qua Next.js (ADR-0004). Next.js không kết nối thẳng tới cơ sở dữ liệu (nguyên tắc P1).

## 4. Cấu trúc mã nguồn

Monorepo dùng pnpm workspace, gồm ba gói:

```
bookshelf/
├── apps/
│   ├── web/                    # Next.js — giao diện (mục 6)
│   │   └── src/
│   │       ├── app/            # Định tuyến (App Router)
│   │       ├── features/       # Module giao diện theo nghiệp vụ
│   │       ├── components/     # Component giao diện dùng chung, theo Atomic Design
│   │       ├── styles/         # Style nền: màu, kiểu chữ, khoảng cách
│   │       └── lib/            # Bộ gọi HTTP dùng chung, phiên đăng nhập, định dạng
│   └── api/                    # NestJS — API (mục 5)
│       └── src/
│           ├── common/         # Thành phần dùng chung
│           ├── database/       # Cấu hình TypeORM, migration
│           ├── mail/           # Gửi email, outbox
│           ├── auth/  catalog/  inventory/  members/  loans/  loan-policies/   # Module nghiệp vụ
│           ├── search/  reports/                                           # Module chỉ đọc
│           ├── jobs/           # Lịch chạy tác vụ nền
│           └── cli/            # Công cụ dòng lệnh
├── packages/
│   └── shared/                 # Kiểu dữ liệu, schema Zod, hằng số, hàm ngày giờ
└── docs/
```

| Quy tắc | Lý do |
|---|---|
| `apps/web` và `apps/api` **không import lẫn nhau**; chỉ dùng chung qua `packages/shared` | Hai ứng dụng build, triển khai và chạy độc lập |
| `packages/shared` chỉ chứa TypeScript thuần: kiểu request và response, **schema kiểm tra đầu vào viết bằng Zod**, hằng số trạng thái, hàm ngày giờ thuần (đổi thời điểm sang ngày theo giờ Việt Nam, định dạng hiển thị). Không phụ thuộc NestJS, Next.js, TypeORM | Dùng được ở trình duyệt, máy chủ Next.js và NestJS (nguyên tắc P6) |
| `packages/shared` **không chứa quy tắc nghiệp vụ**. Tính hạn trả, số ngày quá hạn, giới hạn mượn chỉ diễn ra ở Service của API; web chỉ dùng hàm định dạng để hiển thị kết quả API trả về | Quy tắc nghiệp vụ chỉ nằm ở một nơi (nguyên tắc P1) |
| Entity TypeORM chỉ nằm trong `apps/api` | Cấu trúc bảng là chi tiết nội bộ của API |

Cấu hình công cụ (tsconfig, ESLint, script) được hiện thực trong #16.

## 5. Backend: module theo nghiệp vụ, phân lớp trong module

### 5.1. Các lớp trong một module

| Lớp | Trách nhiệm | Được làm | Không được làm |
|---|---|---|---|
| **Controller** | Nhận HTTP request, trả response | Khai báo route, vai trò được phép (`@Roles`), nhận dữ liệu đã được pipe kiểm tra, gọi Service, chuyển kết quả sang response bằng hàm trong `<module>.mapper.ts` | Chứa nghiệp vụ; gọi Repository; mở giao dịch; trả entity trực tiếp |
| **Service** | Nghiệp vụ | Hiện thực Business Rules, mở giao dịch, khóa dòng, gọi Service của module khác, ghi nhật ký kiểm toán; trả về entity cho Controller | Đọc request/response HTTP; dùng Repository của module khác |
| **Repository / Entity** | Truy cập dữ liệu | Entity TypeORM của module; Repository do TypeORM cung cấp; truy vấn phức tạp đặt trong Service hoặc lớp truy vấn riêng của module | Chứa nghiệp vụ |

**Bên trong một module** (ví dụ `loans/`):

```
loans/
├── loans.module.ts
├── loans.controller.ts         # Lớp Controller
├── loans.service.ts            # Lớp Service
├── loans.mapper.ts             # Chuyển entity sang response (toLoanResponse...)
├── entities/                   # Lớp Entity (loan.entity.ts, loan-item.entity.ts)
└── loans.service.spec.ts       # Kiểm thử
```

### 5.2. Các module

Module nghiệp vụ được chia theo epic trong [User Stories](../requirements/user-stories.md):

| Module | Epic | Phạm vi | Yêu cầu | Dữ liệu sở hữu |
|---|---|---|---|---|
| `auth` | EP-01 Quản lý tài khoản | Tài khoản, vai trò, phiên đăng nhập, kích hoạt, khôi phục mật khẩu, khóa tài khoản | FR-01 | Tài khoản, phiên, token kích hoạt và khôi phục |
| `loan-policies` | EP-01 (US-01-10) | Chính sách mượn trả và các lần thay đổi | FR-09 | Chính sách mượn trả, các lần thay đổi chính sách |
| `catalog` | EP-02 Quản lý danh mục sách | Đầu sách, tác giả, thể loại, nhà xuất bản, trạng thái lưu hành | FR-02 | Đầu sách, tác giả, thể loại, nhà xuất bản |
| `inventory` | EP-03 Quản lý kho sách | Bản sách, vị trí, chuyển trạng thái bản sách (BR mục 2.3), lịch sử trạng thái | FR-03 | Bản sách, vị trí, lịch sử trạng thái |
| `members` | EP-04 Quản lý độc giả | Hồ sơ độc giả, trạng thái thành viên, liên kết với tài khoản độc giả | FR-04-01 → FR-04-07 | Hồ sơ độc giả |
| `loans` | EP-05 Quản lý mượn sách, EP-06 Quản lý trả sách | Sách đang mượn và lịch sử mượn trả của độc giả; kiểm tra điều kiện mượn; phiếu mượn, lượt mượn, trả sách, quá hạn, hủy phiếu, chuyển phiếu | FR-04-08 → FR-04-10, FR-05, FR-06 | Phiếu mượn, lượt mượn |
| `search` | EP-07 Tra cứu sách | Tra cứu sách (**chỉ đọc**) | FR-07 | — |
| `reports` | EP-08 Báo cáo và thống kê | Báo cáo, thống kê (**chỉ đọc**) | FR-08 | — |

Module hạ tầng, không thuộc epic nào:

| Module | Phạm vi | Yêu cầu | Dữ liệu sở hữu |
|---|---|---|---|
| `common` | Kiểm tra quyền, nhật ký kiểm toán, kiểm tra đầu vào, xử lý lỗi, idempotency, phân trang | NFR-05-07, NFR-05-08, GEN | Nhật ký kiểm toán, idempotency key |
| `mail` | Gửi email qua SMTP, outbox | CON-03, NFR-04-05 | Hàng đợi email |

### 5.3. Quan hệ giữa các module

```mermaid
flowchart TD
  loans --> inventory
  loans --> members
  loans --> loanPolicies["loan-policies"]
  inventory --> catalog
  members --> auth
  auth --> mail
  search -. chỉ đọc .-> catalog
  search -. chỉ đọc .-> inventory
  reports -. chỉ đọc .-> loans
  reports -. chỉ đọc .-> inventory
  reports -. chỉ đọc .-> members
  reports -. chỉ đọc .-> catalog
```

Mọi module đều dùng `common`; không vẽ để sơ đồ gọn. Chiều phụ thuộc khớp với bảng phụ thuộc giữa các chức năng ở mục 5 của [Functional Requirements](../requirements/functional-requirements.md): mượn sách cần kho, độc giả và chính sách; kho cần danh mục; tài khoản độc giả liên kết với hồ sơ độc giả; tra cứu và báo cáo tổng hợp dữ liệu từ các nghiệp vụ khác.

1. **Ghi dữ liệu của module khác chỉ qua Service của module đó** (nguyên tắc P2). Ví dụ `loans` đổi trạng thái bản sách qua `InventoryService`, để quy tắc chuyển trạng thái chỉ nằm ở một nơi.
2. **Thao tác nhiều module trong một giao dịch:** Service chủ trì mở giao dịch và truyền `EntityManager` vào phương thức của Service khác, ví dụ `inventoryService.markOnLoan(manager, copyIds)`.
3. **Module chỉ đọc** (`search`, `reports`) được truy vấn trực tiếp bảng của module khác để tối ưu hiệu năng, **không bao giờ ghi**.
4. **Không có phụ thuộc vòng.** Phụ thuộc chỉ đi theo chiều mũi tên trong sơ đồ.
5. Module chỉ export Service; không export Repository (ADR-0002).
6. **Liên kết tài khoản và hồ sơ độc giả** (BR-01-09) lưu ở hồ sơ độc giả, dưới dạng khóa ngoại tới tài khoản, thuộc `members`. `auth` không biết gì về hồ sơ độc giả: khi tạo hồ sơ có tài khoản, `MembersService` gọi `AuthService` để tạo tài khoản rồi lưu liên kết. API dành cho độc giả (sách đang mượn, lịch sử, hồ sơ của mình) tra hồ sơ từ tài khoản đang đăng nhập qua `MembersService.findByAccountId(...)`. Nhờ vậy phụ thuộc chỉ đi một chiều `members → auth`, không thành vòng.
7. **Đường dẫn `/api/me`** thuộc module sở hữu tài nguyên: `GET /api/me` (tài khoản đang đăng nhập, chỉ đọc — nhân viên không tự sửa thông tin tài khoản, US-01-09) thuộc `auth`; `/api/me/member` thuộc `members`; `/api/me/loans` thuộc `loans`. Không tạo module riêng cho `/api/me`.
8. **Kiểm tra điều kiện mượn (FR-04-10)** do `loans` chủ trì. Service dùng trạng thái thành viên từ `members`, giới hạn hiện hành từ `loan-policies` và các lượt mượn đang hiệu lực của chính module. API kiểm tra trước trả kết quả, lý do và số bản còn được mượn cho màn hình độc giả của thủ thư và quầy mượn. Khi xác nhận phiếu, cùng quy tắc được chạy lại trên dữ liệu hiện tại trong giao dịch sau khi khóa hồ sơ độc giả, có tính cả số bản trong phiếu mới.
9. **Sách đang mượn và lịch sử mượn trả của một độc giả (FR-04-08, FR-04-09)** do `loans` trả về, kể cả khi hiển thị trong hồ sơ độc giả của thủ thư. `members` không đọc dữ liệu phiếu mượn, để phụ thuộc chỉ đi chiều `loans → members`.

### 5.4. Thành phần dùng chung (`common`)

| Thành phần | Cơ chế NestJS | Cách làm | Yêu cầu |
|---|---|---|---|
| Xác thực | Guard toàn cục | Tra phiên đăng nhập cho **mọi** route; route công khai gắn `@Public()` (đăng nhập, kích hoạt, khôi phục mật khẩu, kiểm tra tình trạng) | P5, NFR-05-07, GEN-04 |
| Phân quyền | Guard + decorator `@Roles(...)` | Kiểm tra vai trò ở Controller; quyền theo chủ sở hữu (độc giả chỉ xem dữ liệu của mình) kiểm tra ở Service | BR-01-03, BR-04-07, GEN-05 |
| Kiểm tra đầu vào | Pipe toàn cục | Kiểm tra bằng schema Zod từ `packages/shared` | P6, GEN-01 → GEN-03 |
| Xử lý lỗi | Exception Filter toàn cục | Chuyển mọi lỗi sang định dạng chung; lỗi `23505` (trùng), `40P01` (deadlock) của PostgreSQL thành thông báo nghiệp vụ; không lộ thông tin kỹ thuật | NFR-07-03; định dạng chi tiết ở [quy ước API](api-conventions.md) mục 5, 6 |
| Nhật ký kiểm toán | Service gọi tường minh | `AuditService.record(manager, { actor, action, entity, before, after })` trong cùng giao dịch với thao tác. Không dùng subscriber vì subscriber không biết người thực hiện | P4, NFR-05-08 |
| Chống gửi trùng | Service dùng chung `IdempotencyService` | Controller của thao tác mượn, trả, hủy, chuyển phiếu nhận header `Idempotency-Key` và chuyển cho Service nghiệp vụ. Service gọi `IdempotencyService` **bên trong cùng giao dịch** với thao tác: key đã xử lý thì trả lại kết quả cũ; chưa xử lý thì thực hiện thao tác và lưu kết quả cùng lúc với dữ liệu nghiệp vụ. Không làm ở Interceptor vì Interceptor nằm ngoài giao dịch, không bảo đảm thao tác và kết quả được lưu cùng nhau | NFR-04-02, P4 |
| Chống ghi đè | Cột phiên bản TypeORM | `@VersionColumn` cho đối tượng sửa qua form; request cập nhật gửi kèm phiên bản đang xem | GEN-06 |
| Ngày giờ | Hàm thuần trong `packages/shared`, được Service gọi | Lưu `timestamptz` (UTC). Service của API tính ngày nghiệp vụ (hạn trả, số ngày quá hạn, báo cáo theo ngày) theo `Asia/Ho_Chi_Minh` và trả kết quả trong response; web không tự tính lại | NFR-10-04, BR-05-07, BR-06-05, P1 |
| Nhật ký ứng dụng | Logger | `AppLogger` (`ConsoleLogger` của Nest ở chế độ JSON): mỗi dòng một đối tượng JSON gồm thời điểm, mức độ, nội dung, `requestId` và `accountId` (khi đã đăng nhập — guard xác thực gán từ Sprint 1). Middleware `requestContextMiddleware` cấp mã request (giữ `X-Request-Id` dạng UUID từ tầng chuyển tiếp của Next.js), trả lại trong header và ghi một dòng cho mỗi request (phương thức, đường dẫn không kèm query, mã HTTP, thời gian). Che các khóa `password`, `token`, `cookie`, `authorization`…; không ghi mật khẩu, mã phiên, mã liên kết | NFR-09-01, NFR-09-02 |
| Kiểm tra tình trạng | Controller công khai | `GET /api/health` kiểm tra ứng dụng và kết nối PostgreSQL | NFR-09-03 |

## 6. Frontend: module giao diện theo nghiệp vụ

### 6.1. Khu vực và đường dẫn

| Khu vực | Người dùng | Đường dẫn | Thiết bị |
|---|---|---|---|
| Công khai | Chưa đăng nhập | `/login`, `/activate`, `/reset-password` | Mọi thiết bị |
| Độc giả | Độc giả | `/`, `/books/[id]`, `/me/...` | Ưu tiên điện thoại, từ 360 px |
| Nhân viên | Thủ thư, quản trị viên | `/staff/...` | Máy tính, từ 1280 px |

Mỗi khu vực có bố cục riêng (NFR-07-04). Tra cứu yêu cầu đăng nhập (BR-07-06).

```
apps/web/src/
├── app/
│   ├── (public)/               # Khu vực công khai
│   ├── (member)/               # Khu vực độc giả
│   ├── staff/                  # Khu vực nhân viên
│   ├── api/[...path]/route.ts  # Tầng chuyển tiếp mỏng /api/* tới NestJS (ADR-0004)
│   ├── error.tsx, not-found.tsx
│   └── layout.tsx              # Layout gốc: tiếng Việt, giao diện chung
├── features/                   # Module giao diện (mục 6.2)
├── components/                 # Component dùng chung, theo Atomic Design (mục 6.4)
│   ├── atoms/
│   ├── molecules/
│   ├── organisms/
│   └── templates/
├── styles/                     # Nền giao diện: màu, kiểu chữ, khoảng cách
├── lib/
│   ├── api/                    # HttpClient, phần lõi createHttpClient (http-core.ts), ApiError; serverHttp (http.server.ts), browserHttp (http.client.ts);
│   │                           #   upstream.server.ts dùng chung với tầng chuyển tiếp (ADR-0003, ADR-0004).
│   │                           #   Không chứa hàm của nghiệp vụ; mỗi module gọi API qua features/<module>/api/ (mục 6.3)
│   ├── query/                  # QueryClient (trình duyệt, máy chủ), QueryProvider, quy tắc thử lại, xử lý chung 401 (ADR-0003 mục 4, 5)
│   ├── errors/                 # presentError: lỗi → câu thông báo, lỗi theo trường, hành động (quy ước API mục 11.5)
│   ├── auth/                   # Khu vực theo vai trò: đường dẫn công khai, trang chủ của mỗi vai trò (areas.ts, dùng cả ở proxy.ts)
│   ├── forms/                  # sharedSchemaResolver: React Hook Form kiểm tra bằng schema dùng chung, câu lỗi của toFieldErrors (ADR-0005)
│   ├── react-aria/             # ReactAriaProvider: ngôn ngữ vi-VN và điều hướng của React Aria qua router của Next.js (ADR-0005)
│   └── format/                 # Định dạng số và văn bản hiển thị; ngày giờ dùng formatDateTime, formatDate trong packages/shared (quy ước API mục 10)
└── proxy.ts                    # Next.js 16 (tên cũ middleware.ts): chuyển người chưa đăng nhập về /login, đặt header x-pathname; không chạy cho /api
```

### 6.2. Các module giao diện

Mỗi module giao diện tương ứng một module API và chỉ gọi module API đó.

| Module (`features/`) | Màn hình | Đường dẫn | Người dùng | Module API | User Story |
|---|---|---|---|---|---|
| `auth` | Đăng nhập, kích hoạt tài khoản, khôi phục mật khẩu | `/login`, `/activate`, `/reset-password` | Mọi người dùng | `auth` | US-01-01, US-01-04, US-01-11 |
| | Đổi mật khẩu | `/me/password`, `/staff/password` | Mọi người dùng đã đăng nhập | `auth` | US-01-03 |
| | Thông tin cá nhân của nhân viên (chỉ xem) | `/staff/profile` | Thủ thư, quản trị viên | `auth` | US-01-09 |
| | Tài khoản nhân viên: tạo, sửa, khóa, đổi vai trò | `/staff/accounts` | Quản trị viên | `auth` | US-01-05 → US-01-08 |
| `catalog` | Đầu sách: danh sách, chi tiết, thêm, sửa, ngừng và khôi phục lưu hành | `/staff/titles`, `/staff/titles/[id]` | Thủ thư | `catalog` | US-02-01 → US-02-04, US-02-08 |
| | Tác giả, thể loại, nhà xuất bản | `/staff/authors`, `/staff/categories`, `/staff/publishers` | Thủ thư | `catalog` | US-02-05 → US-02-07 |
| `inventory` | Bản sách: nhập, danh sách lọc theo vị trí và trạng thái, chi tiết và lịch sử, đổi trạng thái | `/staff/copies`, `/staff/copies/[id]` | Thủ thư | `inventory` | US-03-01 → US-03-05 |
| | Vị trí lưu trữ | `/staff/locations` | Thủ thư | `inventory` | US-03-02 |
| `members` | Độc giả: danh sách, tìm kiếm, đăng ký, chi tiết, cập nhật, trạng thái | `/staff/members`, `/staff/members/new`, `/staff/members/[id]` | Thủ thư | `members` | US-04-01 → US-04-04 |
| | Hồ sơ của độc giả: xem; sửa số điện thoại, địa chỉ | `/me/profile` | Độc giả | `members` | US-01-09, US-04-07 |
| `loans` | Quầy mượn: lập phiếu | `/staff/circulation/checkout` | Thủ thư | `loans` | US-05-01 → US-05-03 |
| | Sách đang mượn và lịch sử mượn trả trong hồ sơ độc giả (quy tắc 9 mục 5.3) | `/staff/members/[id]` | Thủ thư | `loans` | US-04-05 |
| | Kiểm tra điều kiện mượn trong hồ sơ độc giả và tại quầy mượn | `/staff/members/[id]`, `/staff/circulation/checkout` | Thủ thư | `loans` | US-04-06, US-05-02 |
| | Quầy trả: trả, trả hư hỏng, ghi nhận mất | `/staff/circulation/return` | Thủ thư | `loans` | US-06-01 → US-06-05 |
| | Phiếu mượn: danh sách, chi tiết, hủy, chuyển phiếu; sách đang quá hạn | `/staff/loans`, `/staff/loans/[id]`, `/staff/overdue` | Thủ thư | `loans` | US-05-04, US-05-06, US-05-07, US-06-06 |
| | Sách đang mượn và lịch sử của độc giả | `/me/loans`, `/me/history` | Độc giả | `loans` | US-05-05, US-04-07 |
| `search` | Tra cứu, chi tiết sách | `/`, `/books/[id]` | Độc giả | `search` | US-07-01, US-07-02 |
| | Tra cứu cho nhân viên, gồm cả sách ngừng lưu hành | `/staff/search` | Thủ thư, quản trị viên | `search` | US-07-03 |
| `reports` | Báo cáo kho, mượn trả, quá hạn, độc giả, sách mượn nhiều nhất | `/staff/reports/...` | Thủ thư, quản trị viên | `reports` | US-08-01 → US-08-05 |
| `loan-policies` | Chính sách mượn trả và các lần thay đổi | `/staff/loan-policies` | Quản trị viên | `loan-policies` | US-01-10 |

Ba story không có màn hình riêng: US-01-02 (đăng xuất) là nút trên layout; US-01-12 (khởi tạo quản trị viên đầu tiên) chạy bằng dòng lệnh (mục 12); US-03-06 (kiểm kê theo đợt, mức Could) chưa làm trong MVP.

**Quy tắc giữa các module giao diện:**

1. Mỗi module chỉ gọi module API tương ứng.
2. Module không import component của module khác; thành phần dùng ở nhiều nơi đặt trong `components/` theo đúng cấp Atomic Design (mục 6.4).
3. Màn hình cần dữ liệu của nhiều nghiệp vụ (ví dụ quầy mượn cần độc giả và bản sách) thuộc module chủ trì và gọi API của module đó; API tổng hợp dữ liệu.
4. Một trang (`page.tsx`) được ghép màn hình của nhiều module, mỗi màn hình chỉ gọi API của module mình. Ví dụ `/staff/members/[id]` ghép màn hình hồ sơ của `members` với màn hình điều kiện mượn và lịch sử mượn trả của `loans` (bảng trên, mục 5.3 quy tắc 8, 9).

### 6.3. Bên trong một module giao diện: tách logic và giao diện

Mỗi module giao diện tách thành **phần logic** (không có JSX) và **phần giao diện** (không có logic gọi API hay quản lý dữ liệu), theo mẫu **Container/Presenter**: hook chứa logic, component chỉ hiển thị, màn hình nối hai phần với nhau. Nhờ đó có thể sửa giao diện mà không chạm vào logic và ngược lại, và mỗi phần được kiểm thử riêng.

```
features/loans/
├── api/                        # LOGIC — gọi API (SDK của module, ADR-0003)
│   ├── loans.api.ts            #   createLoansApi(http: HttpClient): hàm theo endpoint; không import bộ gọi HTTP nào
│   └── loans.queries.ts        #   Khóa truy vấn và queryOptions dùng chung cho máy chủ và trình duyệt
├── model/                      # LOGIC — hàm thuần cho hiển thị (không React, không gọi API)
│   ├── loan.view.ts            #   Chuyển dữ liệu API thành dữ liệu hiển thị: nhãn trạng thái, định dạng hạn trả và số ngày quá hạn do API trả về
│   └── loan.view.test.ts
├── hooks/                      # LOGIC — trạng thái và thao tác của màn hình (React hook, không JSX)
│   ├── useCheckout.ts          #   Quầy mượn: độc giả, giỏ sách, quét mã, xác nhận phiếu, lỗi
│   └── useCheckout.test.ts
├── components/                 # GIAO DIỆN — organism, molecule của module (chỉ props và callback)
│   ├── CheckoutCart.tsx
│   └── MemberEligibilityPanel.tsx
├── screens/                    # NỐI — template màn hình: lấy dữ liệu từ hook, truyền cho component
│   └── CheckoutScreen.tsx
└── index.ts                    # Những gì module cho bên ngoài dùng: screens, createLoansApi, loanQueries
```

| Phần | Thư mục | Chứa | Được làm | Không được làm |
|---|---|---|---|---|
| Logic | `api/` | SDK của module và khóa truy vấn | `<module>.api.ts`: hàm theo endpoint, nhận `HttpClient` từ ngoài (`serverHttp` hoặc `browserHttp` — ADR-0003), dùng schema và mã lỗi nghiệp vụ trong `packages/shared`; chuyển tiếp nguyên `ApiError`. `<module>.queries.ts`: khóa truy vấn và `queryOptions`, nơi duy nhất khai báo khóa. Cách viết và mã lỗi có kiểu: [quy ước API](api-conventions.md) mục 11.6 | Dùng React; hiển thị; giữ trạng thái; import `lib/api/http.server` hay `http.client`; xử lý lại lỗi HTTP |
| Logic | `model/` | Hàm thuần cho hiển thị | Chuyển dữ liệu API thành dữ liệu hiển thị; định dạng; sắp xếp, lọc, nhóm để hiển thị; suy ra trạng thái giao diện từ dữ liệu API (ví dụ nút "Xác nhận" bật khi API báo đủ điều kiện) | Gọi API; dùng React; **hiện thực lại quy tắc nghiệp vụ** như tính hạn trả, số ngày quá hạn, giới hạn mượn (đã nằm ở API, nguyên tắc P1) |
| Logic | `hooks/` | Trạng thái và thao tác của màn hình | Dùng `useQuery`, `useInfiniteQuery`, `useMutation` của TanStack Query với khóa trong `api/<module>.queries.ts` và SDK dùng `browserHttp`; giữ trạng thái form và màn hình; tạo `Idempotency-Key` khi bấm xác nhận và giữ tới khi có kết quả; sau lệnh ghi thành công thì `invalidateQueries`; trả về **dữ liệu + hàm thao tác** cho màn hình | Trả về JSX; thao tác DOM; quyết định bố cục; gọi `fetch` trực tiếp |
| Giao diện | `components/` | Organism, molecule của module | Hiển thị theo props; báo thao tác qua callback (`onScan`, `onRemove`, `onConfirm`); giữ trạng thái thuần giao diện (mở/đóng, ô đang chọn); dùng hàm định dạng trong `model/` | Gọi API; import `hooks/` hoặc `api/`; giữ trạng thái nghiệp vụ |
| Nối | `screens/` | Template màn hình | Gọi hook, truyền dữ liệu và callback xuống component; đặt component vào template bố cục | Gọi `fetch` trực tiếp; chứa logic xử lý dữ liệu |

**Chiều phụ thuộc trong một module:**

```mermaid
flowchart LR
  page["app/**/page.tsx"] --> screens["screens/"]
  page --> queries["api/*.queries.ts"]
  screens --> hooks["hooks/"]
  screens --> components["components/"]
  hooks --> queries
  queries --> sdk["api/*.api.ts"]
  hooks --> model["model/"]
  components --> model
```

- `components/` **không** import `hooks/` hay `api/`: component luôn dùng được với dữ liệu giả, nên dễ xem trong thư viện mẫu và dễ kiểm tra các biến thể nội dung (mục 6.4).
- `model/` và `api/` **không** import React: là TypeScript thuần, kiểm thử đơn vị không cần render.
- Màn hình chỉ hiển thị, không có tương tác nào gọi API (không lọc, không tải thêm, không thao tác), có thể là Server Component không dùng hook: trang lấy dữ liệu bằng `fetchQuery` với `serverHttp` rồi truyền qua props. Màn hình còn lại dùng cách lấy trước và hydrate ở mục 6.5.

**Ví dụ — quầy mượn** (mã minh họa, rút gọn để thấy cách chia phần; chưa xử lý đầy đủ trạng thái đang tải và lỗi):

```tsx
// hooks/useCheckout.ts — LOGIC: không có JSX
const loansApi = createLoansApi(browserHttp);     // SDK dùng bộ gọi của trình duyệt (ADR-0003)

export function useCheckout(member: MemberEligibilityView) {
  const queryClient = useQueryClient();
  const [items, setItems] = useState<CheckoutItem[]>([]);
  const idempotencyKey = useRef<string | null>(null);  // khóa của lần xác nhận đang chờ kết quả
  function changeCart(update: (xs: CheckoutItem[]) => CheckoutItem[]) {
    idempotencyKey.current = null;                  // giỏ đổi là request khác: lần xác nhận sau dùng khóa mới
    setItems(update);
  }

  const scan = useMutation({                       // API trả 200 { eligible, reasons, copy }: "không đạt" là dữ liệu
    mutationFn: (code: string) => loansApi.checkCopy(member.id, code),
    onSuccess: (result) => {
      const copy = result.copy;                    // có khi eligible là true (quy ước API mục 4)
      if (result.eligible && copy) changeCart((xs) => [...xs, { copyId: copy.id, copyCode: copy.copyCode }]);
    },
  });
  const confirm = useMutation({                    // lệnh ghi: không tự thử lại
    mutationFn: () => {
      idempotencyKey.current ??= crypto.randomUUID();  // tạo khi bấm xác nhận; gửi lại sau lỗi mạng, timeout, 5xx dùng đúng khóa cũ
      return loansApi.createLoan({ memberId: member.id, copyIds: items.map((i) => i.copyId) }, idempotencyKey.current);
    },
    onSuccess: () => {
      idempotencyKey.current = null;
      void queryClient.invalidateQueries({ queryKey: loanQueries.all });
    },
    onError: (error) => {                          // 4xx là kết quả đã có: lần xác nhận sau dùng khóa mới
      if (error instanceof ApiError && error.kind === "http" && error.status !== null && error.status < 500) {
        idempotencyKey.current = null;
      }
    },
  });
  function removeItem(copyId: number) {
    changeCart((xs) => xs.filter((i) => i.copyId !== copyId));
  }
  return {
    scanResult: scan.data, scanError: scan.error, confirmError: confirm.error,  // ApiError, tầng UI hiển thị
    scanCopy: scan.mutate, confirm: () => confirm.mutate(), removeItem,
    cartItems: toCartView(items),                  // model/: chuyển sang dữ liệu hiển thị
    canConfirm: canConfirmCheckout(member, items) && !confirm.isPending,
  };
}

// components/CheckoutCart.tsx — GIAO DIỆN: chỉ props và callback
export function CheckoutCart({ items, onRemove }: { items: CheckoutItemView[]; onRemove: (copyId: number) => void }) {
  return <DataTable rows={items} columns={cartColumns} onRowAction={onRemove} />;
}

// screens/CheckoutScreen.tsx — NỐI: lấy từ hook, truyền cho component
export function CheckoutScreen({ member }: { member: MemberEligibilityView }) {
  const checkout = useCheckout(member);
  return (
    <FormPageTemplate title="Lập phiếu mượn">
      <ScanInput onScan={checkout.scanCopy} />
      <MemberEligibilityPanel member={member} />
      <CheckoutCart items={checkout.cartItems} onRemove={checkout.removeItem} />
      <Button disabled={!checkout.canConfirm} onClick={checkout.confirm}>Xác nhận</Button>
    </FormPageTemplate>
  );
}
```

**Kiểm thử theo từng phần** (công cụ và các mức kiểm thử: [Kế hoạch kiểm thử](../testing/test-plan.md)):

| Phần | Cách kiểm thử |
|---|---|
| `model/` | Kiểm thử đơn vị hàm thuần |
| `hooks/` | Kiểm thử hook với SDK nhận một `HttpClient` giả |
| `components/` | Render với các biến thể dữ liệu giả (mục 6.4, quy tắc 7) |
| `api/` | Kiểm thử SDK với `HttpClient` giả; đối chiếu định dạng response bằng schema |

**Trang trong `app/`** chỉ ghép module vào đường dẫn, lấy dữ liệu ban đầu bằng TanStack Query với `serverHttp` rồi hydrate (mục 6.5, ADR-0003), và chỉ import từ `index.ts` của module:

```tsx
// app/staff/loans/[id]/page.tsx — Server Component
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { serverHttp } from "@/lib/api/http.server";
import { createLoansApi, LoanDetailScreen, loanQueries } from "@/features/loans";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const loanId = Number((await params).id);
  const queryClient = new QueryClient();   // mới cho mỗi request: không lộ dữ liệu giữa người dùng
  await queryClient.prefetchQuery(loanQueries.detail(createLoansApi(serverHttp), loanId));
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <LoanDetailScreen loanId={loanId} />  {/* useQuery cùng khóa: có dữ liệu ngay */}
    </HydrationBoundary>
  );
}
```

### 6.4. Tổ chức giao diện theo Atomic Design

Component giao diện được tổ chức theo [Atomic Design](https://atomicdesign.bradfrost.com/chapter-2/) (Brad Frost): giao diện được xây từ những phần nhỏ nhất ghép dần thành màn hình hoàn chỉnh, qua năm cấp. Atomic Design là **mô hình tư duy, không phải quy trình làm tuần tự**: có thể bắt đầu từ một màn hình rồi tách ngược ra các phần nhỏ; các phần ảnh hưởng tới tổng thể và ngược lại.

| Cấp | Định nghĩa | Ở BookShelf | Nơi đặt | Ví dụ |
|---|---|---|---|---|
| **Atoms** | Phần tử giao diện cơ bản, không chia nhỏ hơn được nữa mà vẫn dùng được | Component cơ bản, bọc component của React Aria Components và áp dụng style nền ([ADR-0005](adr/0005-ui-tooling.md)) | `components/atoms/` | `Button`, `Input`, `Label`, `Select`, `Checkbox`, `Badge`, `Icon`, `Spinner`, `Heading` |
| **Molecules** | Nhóm nhỏ atoms hoạt động như một đơn vị, **chỉ làm một việc** | Tổ hợp nhỏ dùng lại ở nhiều nơi | `components/molecules/` | `FormField` (nhãn + ô nhập + thông báo lỗi), `SearchBox`, `ScanInput` (ô quét mã, nhận Enter từ máy quét), `StatusBadge` (nhãn kèm sắc thái màu; nhận `label` và `tone`, không biết trạng thái nghiệp vụ), `Pagination`, `DateText` |
| **Organisms** | Thành phần phức tạp ghép từ molecules, atoms hoặc organisms khác, tạo thành một phần riêng biệt của giao diện | **Dùng chung:** khung điều hướng, bảng dữ liệu, hộp xác nhận. **Theo nghiệp vụ:** phần giao diện chỉ một module dùng | Dùng chung: `components/organisms/`. Theo nghiệp vụ: `features/<module>/components/` | Dùng chung: `AppHeader`, `StaffSidebar`, `DataTable`, `ConfirmDialog`, `EmptyState`. Theo nghiệp vụ: `CheckoutCart` (giỏ sách ở quầy mượn), `LoanItemsTable`, `MemberEligibilityPanel`, `BookResultList` |
| **Templates** | Đặt các component vào bố cục trang, thể hiện **cấu trúc nội dung** (khung) chứ không phải nội dung cụ thể | **Template bố cục dùng chung** cho từng khu vực và từng kiểu trang; **màn hình của module** (`screens/`) đặt organisms vào template, nhận dữ liệu qua props | Dùng chung: `components/templates/`. Màn hình: `features/<module>/screens/` | `StaffLayout`, `MemberLayout`, `ListPageTemplate`, `DetailPageTemplate`, `FormPageTemplate`; `CheckoutScreen`, `LoanDetailScreen` |
| **Pages** | Template cụ thể với **nội dung thật** | Trang của Next.js: lấy dữ liệu thật bằng `prefetchQuery` với `serverHttp`, hydrate cho màn hình | `app/**/page.tsx` | `app/staff/loans/[id]/page.tsx` (mục 6.3) |

```mermaid
flowchart LR
  subgraph shared ["components/ — dùng chung"]
    atoms["atoms"] --> molecules["molecules"] --> organisms["organisms"] --> templates["templates"]
  end
  subgraph feature ["features/ — theo từng module"]
    fcomp["components/<br/>organisms, molecules nghiệp vụ"] --> screens["screens/<br/>template màn hình"]
  end
  atoms --> fcomp
  molecules --> fcomp
  organisms --> fcomp
  organisms --> screens
  templates --> screens
  screens --> pages["app/**/page.tsx<br/>pages: dữ liệu thật"]
```

**Quy tắc:**

1. **Chỉ import từ cùng cấp hoặc cấp thấp hơn**, theo chiều mũi tên: atoms không import molecules; molecules không import organisms; component dùng chung trong `components/` không import gì từ `features/`.
2. **Atoms và molecules chỉ hiển thị:** nhận dữ liệu qua props, báo sự kiện qua callback; không gọi API, không biết nghiệp vụ, không dùng kiểu dữ liệu nghiệp vụ. Việc ánh xạ trạng thái nghiệp vụ (đang mượn, quá hạn, ngừng lưu hành…) sang nhãn và sắc thái hiển thị nằm trong `model/` của module.
3. **Organisms dùng chung không biết nghiệp vụ** (ví dụ `DataTable` nhận cột và dòng, không biết đó là phiếu mượn). Organisms của module được dùng kiểu dữ liệu nghiệp vụ từ `packages/shared` nhưng **không gọi API**; thao tác được báo lên qua callback.
4. **Chỉ trang (`page.tsx`), layout (`layout.tsx`) và hook (`hooks/`) gọi API**: trang lấy dữ liệu ban đầu bằng TanStack Query với `serverHttp`; layout khu vực lấy người dùng hiện tại (mục 6.6); hook dùng TanStack Query với `browserHttp` khi người dùng thao tác (mục 6.3, 6.5). Component ở mọi cấp không gọi API.
5. **Một component dùng ở từ hai module trở lên** thì chuyển từ `features/<module>/components/` lên `components/` đúng cấp của nó.
6. **Style nền** (bảng màu, kiểu chữ, khoảng cách, bo góc) định nghĩa tập trung trong `styles/`, áp dụng qua atoms; không đặt giá trị màu hay cỡ chữ rời rạc trong component. Bảng màu phải đạt tương phản tối thiểu 4,5:1 (NFR-08-03).
7. **Mỗi màn hình được kiểm tra với các biến thể nội dung thật**, như cách Atomic Design dùng cấp pages để kiểm tra hệ thống: danh sách rỗng, danh sách rất dài, tên sách rất dài, độc giả có và không có sách quá hạn, vai trò thủ thư so với quản trị viên. Biến thể nào làm vỡ giao diện thì sửa lại organism, molecule hoặc template liên quan.

Thư viện mẫu là Storybook: mỗi component có story theo cấp (`Atoms/`, `Molecules/`, `Organisms/`, `Templates/`), addon a11y kiểm tra khả năng tiếp cận ([ADR-0005](adr/0005-ui-tooling.md) mục 4).

### 6.5. Render và lấy dữ liệu

Dữ liệu từ API do TanStack Query quản lý ([ADR-0003](adr/0003-tanstack-query.md)); trình duyệt chỉ gọi Next.js, không bao giờ gọi thẳng NestJS ([ADR-0004](adr/0004-nextjs-gateway.md)).

```
Trình duyệt ── /staff/loans/5 ──► nginx ──► Next.js: Server Component ── serverHttp ──────────────┐
                                             prefetchQuery → HydrationBoundary                  │ 127.0.0.1:4000
Trình duyệt ── /api/loans ──────► nginx ──► Next.js: Route Handler chuyển tiếp nguyên request ──┤ (chỉ cookie phiên;
  (browserHttp, useQuery/useMutation)        (không qua serverHttp; lỗi do browserHttp chuẩn hóa) ▼  upstream.server.ts)
                                                                                             NestJS
```

| Loại màn hình | Cách làm |
|---|---|
| Danh sách, chi tiết, báo cáo | **Server Component** (`page.tsx`) tạo `QueryClient` mới cho request, `prefetchQuery` với khóa trong `api/<module>.queries.ts` và SDK dùng `serverHttp` (gọi NestJS trực tiếp ở `127.0.0.1:4000`, chuyển tiếp cookie phiên), rồi bọc màn hình trong `HydrationBoundary`. Dữ liệu quyết định trang (không tìm thấy, chưa đăng nhập) dùng `fetchQuery` để `notFound()` hoặc `redirect()` |
| Form, quầy mượn trả, hộp thoại, cuộn vô hạn | **Client Component**: hook dùng `useQuery`, `useInfiniteQuery`, `useMutation` với cùng khóa, SDK dùng `browserHttp` (gọi `/api/...` tương đối; Next.js chuyển tiếp tới NestJS) |
| Thay đổi dữ liệu | `useMutation`; mượn, trả, hủy, chuyển phiếu gửi kèm `Idempotency-Key`; không tự thử lại; thành công thì `invalidateQueries` các khóa liên quan |

Dữ liệu theo người dùng không được cache ở máy chủ: `QueryClient` mới cho mỗi request, gọi API với `no-store`. Ở trình duyệt, cache của TanStack Query bị xóa khi đăng xuất hoặc gặp 401 và không lưu xuống bộ nhớ trình duyệt (ADR-0003 mục 7). Không dùng thư viện trạng thái toàn cục khác; trạng thái thuần giao diện nằm trong component và hook của module (mục 6.3).

### 6.6. Đăng nhập và phân quyền trên giao diện

- `proxy.ts` (Next.js 16 đổi tên từ `middleware.ts`) chỉ kiểm tra có cookie phiên hay không; không có thì chuyển về `/login` kèm đường dẫn để quay lại. `proxy.ts` không chuyển tiếp `/api` (việc của Route Handler `app/api/[...path]` — ADR-0004).
- `proxy.ts` gắn đường dẫn và query của trang đang mở vào header `x-pathname` của request (#19), vì Server Component không tự đọc được URL của mình. Khi API trả 401 lúc render, `serverHttp` dùng header này để chuyển về `/login?next=…` (chỉ nhận đường dẫn trong site).
- Layout khu vực độc giả và nhân viên gọi `GET /api/me` để lấy người dùng và vai trò; phiên hết hạn thì về `/login`; sai vai trò thì hiện trang không có quyền.
- Sau khi đăng nhập, người dùng quay lại trang `next` nếu trang đó thuộc khu vực của vai trò mình; nếu không, mỗi vai trò được chuyển tới khu vực của mình: độc giả tới `/`, thủ thư và quản trị viên tới `/staff` (`pathAfterSignIn` trong `features/auth/model/`). Nhân viên mở `/` cũng được chuyển tới `/staff`.
- Ẩn nút và menu theo vai trò chỉ để giao diện gọn; quyền thật sự do API kiểm tra (nguyên tắc P1).

### 6.7. Form, thông báo lỗi và quầy mượn trả

- Form kiểm tra bằng cùng schema Zod với API (P6); lỗi từ API hiển thị cạnh đúng trường ([Quy ước API](api-conventions.md) mục 5, 11); không hiển thị thông tin kỹ thuật (NFR-07-03).
- Thao tác không thể hoàn tác luôn qua hộp xác nhận (GEN-10).
- Quầy mượn trả: ô nhập mã luôn có sẵn con trỏ, máy quét mã vạch hoạt động như bàn phím và gửi Enter (CON-04); toàn bộ thao tác làm được bằng bàn phím (NFR-07-02, NFR-08-02); mỗi lần quét gọi API kiểm tra ngay.
- Giao diện tiếng Việt, `<html lang="vi">` (CON-02); ngày giờ `dd/MM/yyyy HH:mm` theo UTC+7 (GEN-08); trường nhập có nhãn, tương phản tối thiểu 4,5:1, trạng thái không chỉ dùng màu (NFR-08); `error.tsx`, `not-found.tsx` hiển thị thông báo tiếng Việt (NFR-03-04).
- Thư viện component giao diện là React Aria Components, thư viện form là React Hook Form với schema Zod dùng chung, style viết bằng CSS Modules với biến trong `styles/tokens.css` ([ADR-0005](adr/0005-ui-tooling.md)).

## 7. Dữ liệu

### 7.1. Mô hình dữ liệu khái niệm

```mermaid
erDiagram
  ACCOUNT ||--o{ SESSION : "có"
  ACCOUNT ||--o{ AUTH_TOKEN : "có"
  ACCOUNT |o--o| MEMBER : "liên kết"
  MEMBER ||--o{ MEMBER_STATUS_CHANGE : "thay đổi trạng thái"
  TITLE }o--o{ AUTHOR : "tác giả"
  TITLE }o--o{ CATEGORY : "thể loại"
  TITLE }o--o| PUBLISHER : "nhà xuất bản"
  TITLE ||--o{ COPY : "có"
  LOCATION ||--o{ COPY : "chứa"
  COPY ||--o{ COPY_STATUS_CHANGE : "thay đổi trạng thái"
  MEMBER ||--o{ LOAN : "mượn"
  ACCOUNT ||--o{ LOAN : "thủ thư lập"
  LOAN ||--|{ LOAN_ITEM : "gồm"
  COPY ||--o{ LOAN_ITEM : "được mượn"
  LOAN |o--o| LOAN : "chuyển từ"
  LOAN_POLICY ||--o{ LOAN_POLICY_CHANGE : "thay đổi"
  ACCOUNT ||--o{ AUDIT_LOG : "thực hiện"
  ACCOUNT ||--o{ IDEMPOTENCY_KEY : "gửi yêu cầu"
  ACCOUNT ||--o{ OUTBOX_EMAIL : "nhận email"
```

| Đối tượng | Ý nghĩa | Module sở hữu |
|---|---|---|
| `ACCOUNT`, `SESSION`, `AUTH_TOKEN` | Tài khoản; phiên đăng nhập; token kích hoạt và khôi phục mật khẩu | `auth` |
| `TITLE`, `AUTHOR`, `CATEGORY`, `PUBLISHER` | Đầu sách và danh mục phụ | `catalog` |
| `COPY`, `LOCATION`, `COPY_STATUS_CHANGE` | Bản sách, vị trí, các lần thay đổi trạng thái | `inventory` |
| `MEMBER`, `MEMBER_STATUS_CHANGE` | Hồ sơ độc giả, liên kết tối đa một tài khoản qua khóa ngoại lưu ở hồ sơ (BR-01-09, mục 5.3 quy tắc 6); các lần thay đổi trạng thái thành viên (BR-04-08) | `members` |
| `LOAN`, `LOAN_ITEM` | Phiếu mượn và lượt mượn; phiếu mới liên kết phiếu gốc khi chuyển phiếu (BR-05-19) | `loans` |
| `LOAN_POLICY`, `LOAN_POLICY_CHANGE` | Chính sách mượn trả và các lần thay đổi | `loan-policies` |
| `AUDIT_LOG`, `IDEMPOTENCY_KEY` | Nhật ký kiểm toán; kết quả của yêu cầu đã xử lý | `common` |
| `OUTBOX_EMAIL` | Email chờ gửi và trạng thái gửi | `mail` |

Trạng thái và chuyển trạng thái của từng đối tượng theo mục 2 của [Business Rules](../requirements/business-rules.md). Tên đối tượng theo bảng thuật ngữ, tên bảng và giá trị trạng thái theo [Quy ước đặt tên và viết mã](../development/coding-conventions.md). Sơ đồ chi tiết (bảng, cột, kiểu, ràng buộc, index) ở [Thiết kế cơ sở dữ liệu](database.md).

### 7.2. Nguyên tắc dữ liệu

| Nguyên tắc | Yêu cầu |
|---|---|
| Thời điểm lưu kiểu `timestamptz` | NFR-10-04 |
| Ràng buộc duy nhất, khóa ngoại, `CHECK` trạng thái và partial unique index (lượt mượn đang hiệu lực) đặt ở cơ sở dữ liệu | NFR-10-01, NFR-10-05, BR-03-05, P3 |
| Không xóa vật lý dữ liệu có lịch sử; loại bỏ bằng trạng thái | NFR-10-02 |
| Chuyển trạng thái bản sách chỉ qua `InventoryService`, theo bảng chuyển trạng thái hợp lệ | BR-03-12 |
| Hai tài khoản cơ sở dữ liệu: **migrator** (sở hữu schema, chạy migration) và **app** (chỉ đọc ghi dữ liệu, không có quyền DDL, không có quyền `UPDATE`, `DELETE` trên nhật ký kiểm toán); chi tiết ở [database.md](database.md) mục 6 | NFR-05-08, NFR-10 |
| Tìm kiếm không dấu dùng `unaccent` và index `pg_trgm` qua hàm bọc bất biến `normalize_search_text` ([database.md](database.md) mục 5) | FR mục 4.10, ADR-0002 |
| Ảnh bìa (US-02-08, mức Could) lưu trên đĩa VPS, ngoài thư mục mã nguồn, được nginx phục vụ; cơ sở dữ liệu chỉ lưu đường dẫn; nằm trong phạm vi sao lưu | NFR-05-09, NFR-11 |

## 8. Giao tiếp API

| Nội dung | Quy định |
|---|---|
| Kiểu API | REST, dữ liệu JSON, tiền tố chung `/api` |
| Đường vào | Trình duyệt gọi `/api/...` cùng nguồn; Next.js chuyển tiếp mỏng tới NestJS, không đọc hay sửa nội dung; nginx không định tuyến tới NestJS ([ADR-0004](adr/0004-nextjs-gateway.md)) |
| Đường dẫn | Danh từ số nhiều theo tài nguyên (`/api/loans`, `/api/members/{id}`); thao tác nghiệp vụ không phải CRUD dùng hành động con (`/api/loans/{id}/cancel`, `/api/loans/{id}/transfer`) |
| Xác thực | Cookie phiên đăng nhập (mục 10); không dùng token trong header |
| CORS | **Không bật.** Giao diện và `/api` cùng một nguồn (cùng tên miền, đều do Next.js phục vụ), nên trình duyệt tự gửi cookie phiên và không cần cấu hình CORS; request từ nguồn khác không đọc được phản hồi của API |
| Kiểu dữ liệu | Kiểu request và response định nghĩa trong `packages/shared`, dùng ở cả web và API |
| Phân trang | Mặc định 20, tối đa 100 (GEN-07); theo số trang cho bảng, theo con trỏ cho cuộn vô hạn |
| Chống gửi trùng | Header `Idempotency-Key` cho mượn, trả, hủy, chuyển phiếu (NFR-04-02) |
| Chống ghi đè | Trường phiên bản trong request cập nhật (GEN-06) |
| Lỗi | Một định dạng chung (RFC 9457), chỉ rõ trường lỗi, thông báo tiếng Việt (GEN-03); lỗi không bao giờ trả 200 |
| Phiên bản API | Không đánh phiên bản trong MVP (mục 1.3) |

Định dạng lỗi, mã trạng thái HTTP và quy ước chi tiết: [Quy ước API](api-conventions.md).

## 9. Luồng xử lý chính

### 9.1. Đăng nhập

```mermaid
sequenceDiagram
  actor U as Người dùng
  participant W as Next.js
  participant A as NestJS (auth)
  participant D as PostgreSQL
  U->>W: Nhập email và mật khẩu
  W->>A: POST /api/auth/login
  A->>D: Đọc tài khoản, kiểm tra trạng thái và số lần sai
  A->>A: So khớp mật khẩu (Argon2id)
  A->>D: Tạo phiên, lưu mã băm của token
  A-->>W: Set-Cookie: sid (HttpOnly, Secure, SameSite=Lax)
  W-->>U: Chuyển tới khu vực theo vai trò
```

### 9.2. Mượn sách

```mermaid
sequenceDiagram
  actor L as Thủ thư
  participant W as Next.js (quầy mượn)
  participant LS as LoansService
  participant IS as InventoryService
  participant D as PostgreSQL
  L->>W: Quét thẻ độc giả và các bản sách, xác nhận
  W->>LS: POST /api/loans (Idempotency-Key)
  LS->>D: BEGIN
  LS->>D: IdempotencyService: key đã xử lý chưa? (đã xử lý thì trả lại kết quả cũ)
  LS->>D: Khóa hồ sơ độc giả (FOR UPDATE)
  LS->>LS: Kiểm tra trạng thái thành viên, sách quá hạn, giới hạn mượn
  LS->>IS: lockEligibleCopies(manager, copyIds đã sắp xếp)
  IS->>D: Khóa các bản sách (FOR UPDATE), kiểm tra đủ điều kiện cho mượn
  LS->>D: Tạo phiếu mượn và lượt mượn
  LS->>IS: markOnLoan(manager, copyIds)
  LS->>D: Ghi nhật ký kiểm toán; IdempotencyService lưu kết quả
  LS->>D: COMMIT
  LS-->>W: 201 — phiếu mượn
```

- **Khóa hồ sơ độc giả** để hai phiếu mượn đồng thời của cùng một độc giả không vượt giới hạn (BR-05-05).
- **Khóa bản sách theo thứ tự `id` tăng dần** để tránh deadlock (ADR-0002); partial unique index chặn mượn trùng nếu mã nguồn sai sót (P3).
- Sau khi nhận khóa idempotency, thực hiện nghiệp vụ trong một savepoint. Nếu nghiệp vụ trả lỗi 4xx, quay lui về savepoint để bỏ mọi thay đổi nghiệp vụ, lưu mã HTTP và nội dung lỗi, rồi commit giao dịch ngoài trước khi trả lỗi. Nếu xảy ra lỗi 5xx, rollback toàn bộ giao dịch để lần gửi lại có thể xử lý lại. Xem [quy ước API](api-conventions.md) mục 8.
- Trả sách, hủy phiếu, chuyển phiếu theo cùng khuôn mẫu: một giao dịch, khóa dòng liên quan, ghi nhật ký kiểm toán.

## 10. Bảo mật

| Nội dung | Cách làm | Yêu cầu |
|---|---|---|
| Băm mật khẩu | Argon2id | NFR-05-01 |
| Phiên đăng nhập | Token ngẫu nhiên 256 bit, cơ sở dữ liệu chỉ lưu mã băm; cookie `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/` | NFR-05-06 |
| Hết hạn phiên | Không hoạt động 30 phút (nhân viên), 7 ngày (độc giả) | NFR-05-04 |
| Hủy phiên | Đăng xuất, đổi mật khẩu, khóa tài khoản, đổi email | FR-01-02, FR-01-03, FR-01-07, BR-01-14 |
| Chống dò mật khẩu | 5 lần sai trong 15 phút thì chặn 15 phút (lưu trong cơ sở dữ liệu); nginx giới hạn thêm tần suất gọi `/api/auth/*` | NFR-05-03 |
| Token kích hoạt, khôi phục | Ngẫu nhiên, lưu mã băm, dùng một lần; hết hạn 72 giờ và 30 phút; vô hiệu khi cấp token mới hoặc đổi email | NFR-05-05, BR-01-11, BR-01-14 |
| Chống CSRF | `SameSite=Lax` và NestJS kiểm tra header `Origin` của request thay đổi dữ liệu; tầng chuyển tiếp của Next.js gửi nguyên `Origin` | NFR-05 |
| Cổng vào | Chỉ nginx mở ra Internet và chỉ chuyển tới Next.js; NestJS nghe `127.0.0.1`, chỉ nhận request từ Next.js; tầng chuyển tiếp chỉ gửi danh sách header cho phép và cookie phiên, chặn đường dẫn ra ngoài `/api/`; NestJS chỉ tin `X-Forwarded-For` từ `127.0.0.1` | ADR-0004 |
| CORS | Không bật; giao diện và API cùng nguồn (mục 8) | NFR-05 |
| Phân quyền | Mặc định từ chối; guard xác thực và vai trò; quyền chủ sở hữu ở Service | P5, NFR-05-07 |
| Header bảo mật | nginx thêm HSTS, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` | NFR-05-06 |
| Truy vấn | Mọi SQL tùy chỉnh dùng tham số; không ghép chuỗi đầu vào | ADR-0002 |
| Quyền cơ sở dữ liệu | Hai tài khoản migrator và app (mục 7.2) | NFR-05-08 |
| Thông tin bí mật | Biến môi trường, tệp cấu hình trên VPS ngoài repo, quyền đọc hạn chế; repo chỉ có `.env.example`. Máy phát triển giả lập kho secret bằng OpenBao (ADR-0006): mỗi dịch vụ trong Docker có danh tính AppRole riêng, chỉ đọc được mật khẩu của mình, nhận qua OpenBao Agent và Compose secret, không qua biến môi trường ([local-setup.md](../development/local-setup.md) mục 5) | NFR-05-12, NFR-06-06 |
| Nhật ký | Không ghi mật khẩu, mã phiên, mã liên kết | NFR-09-02 |

## 11. Tác vụ nền

Chạy trong tiến trình NestJS bằng `@nestjs/schedule`.

| Tác vụ | Lịch | Cách làm | Yêu cầu |
|---|---|---|---|
| Gửi email (Transactional Outbox) | Mỗi 30 giây | Thao tác nghiệp vụ ghi email vào bảng outbox **trong cùng giao dịch**, không gửi trực tiếp. Tác vụ lấy email chưa gửi, gửi qua SMTP; lỗi thì thử lại 3 lần trong vòng 30 phút (mức tối thiểu của NFR-04-05), lần thử lại thứ 3 vẫn lỗi thì đánh dấu thất bại và ghi log | NFR-04-05, CON-03 |
| Đối soát số lượng | 02:00 hằng ngày (UTC+7) | So khớp số bản sách `Đang mượn` với số lượt mượn đang hiệu lực; lệch thì ghi log cảnh báo | NFR-10-03 |
| Dọn dữ liệu tạm | 03:00 hằng ngày (UTC+7) | Xóa phiên đăng nhập đã hết hạn; token kích hoạt và khôi phục đã dùng hoặc đã hết hạn; idempotency key cũ hơn 24 giờ; email trong outbox đã gửi xong quá 30 ngày. Không xóa dữ liệu nghiệp vụ hay nhật ký kiểm toán | NFR-05-04, NFR-05-05, NFR-10-02 |

Outbox lấy việc bằng `SELECT … FOR UPDATE SKIP LOCKED`; tác vụ theo lịch dùng advisory lock của PostgreSQL. Nhờ đó chạy đúng kể cả khi có nhiều tiến trình API, dù quy mô hiện tại chỉ cần một.

## 12. Vận hành

| Nội dung | Cách làm | Yêu cầu |
|---|---|---|
| Migration | TypeORM CLI, chạy bằng tài khoản migrator như một bước triển khai | ADR-0002 |
| Khởi tạo quản trị viên đầu tiên | Lệnh NestJS không mở cổng (`createApplicationContext`), dùng lại `AuthService` và `mail`; chỉ gửi liên kết qua email, không in ra màn hình | FR-01-14, BR-01-13 |
| Cấu hình | Mỗi ứng dụng đọc biến môi trường; tệp cấu hình trên VPS ngoài repo | NFR-06-06 |
| Nhật ký | Ứng dụng ghi JSON ra stdout (dòng mức `error`, `fatal` ra stderr); trình quản lý tiến trình thu cả hai và xoay vòng; giữ 30 ngày | NFR-09-01, NFR-09-06 |
| Theo dõi | Dịch vụ bên ngoài gọi `/api/health`; cảnh báo khi ngừng phản hồi quá 5 phút | NFR-09-04, NFR-09-05 |
| Sao lưu | `pg_dump` hằng ngày ngoài giờ mở cửa, cùng thư mục ảnh tải lên; mã hóa; đẩy sang kho tách biệt; giữ 30 ngày; diễn tập khôi phục | NFR-11 |

## 13. Triển khai

### 13.1. Các môi trường

| Môi trường | Nơi chạy | Cách chạy | Email |
|---|---|---|---|
| Phát triển | Máy của thành viên | Docker Compose chạy PostgreSQL 18, Mailpit và OpenBao (kho secret, ADR-0006: PostgreSQL, `migrate`, `api` trong Docker lấy mật khẩu từ đây); web và api chạy bằng pnpm để tự tải lại. Profile `full` chạy thêm nginx → web → api đã build trong container, bố trí như VPS, để kiểm tra toàn chuỗi | Mailpit hứng email, không gửi ra ngoài |
| Kiểm thử | VPS | Cài trực tiếp như môi trường thật (ADR-0001) | Dịch vụ email thật, chỉ gửi tới địa chỉ của nhóm |
| Thật | VPS | Cài trực tiếp: nginx, Node.js, PostgreSQL, trình quản lý tiến trình | Dịch vụ email thật |

Cách dựng môi trường phát triển: [docs/development/local-setup.md](../development/local-setup.md) (#17); trình quản lý tiến trình (systemd hoặc PM2) và việc dùng chung hay tách VPS cho môi trường kiểm thử trong #18.

### 13.2. Sơ đồ triển khai

**Môi trường phát triển** — Docker chỉ chạy dịch vụ phụ trợ (ADR-0001):

```mermaid
flowchart LR
  dev([Lập trình viên]) --> browser["Trình duyệt"]
  subgraph PC ["Máy phát triển"]
    browser --> web["apps/web<br/>pnpm dev"]
    api["apps/api<br/>pnpm dev"]
    web -- "chuyển tiếp /api/*,<br/>Server Component" --> api
    subgraph compose ["Docker Compose"]
      db[("PostgreSQL 18")]
      mailpit["Mailpit<br/>hứng email"]
      openbao["OpenBao<br/>kho secret"]
      agent["OpenBao Agent<br/>AppRole bookshelf-postgres"]
    end
    openbao -- "mật khẩu" --> agent
    agent -- "Compose secret" --> db
    api --> db
    api -- SMTP --> mailpit
    browser -- "xem email" --> mailpit
  end
```

**Môi trường kiểm thử và môi trường thật** — cài trực tiếp trên VPS, không dùng Docker (ADR-0001):

```mermaid
flowchart LR
  internet([Internet]) -- "443 HTTPS" --> nginx
  subgraph VPS ["VPS"]
    nginx["nginx<br/>chứng chỉ Let's Encrypt"]
    subgraph pm ["Trình quản lý tiến trình"]
      web["Next.js standalone<br/>127.0.0.1:3000"]
      api["NestJS + tác vụ nền<br/>127.0.0.1:4000"]
    end
    db[("PostgreSQL 18<br/>127.0.0.1:5432")]
    cli["Công cụ dòng lệnh<br/>migration, khởi tạo quản trị viên"]
    backup["Sao lưu hằng ngày<br/>pg_dump + ảnh tải lên"]
    nginx -- "mọi request" --> web
    web -- "chuyển tiếp /api/*,<br/>Server Component" --> api
    api --> db
    cli --> db
    backup --> db
  end
  operator([Người vận hành]) -- SSH --> cli
  api -- SMTP --> mail["Dịch vụ gửi email"]
  backup -- "mã hóa" --> offsite[("Kho lưu trữ tách biệt")]
  monitor["Dịch vụ theo dõi"] -- "GET /api/health" --> nginx
```

### 13.3. Các bước triển khai

1. Build `apps/web` (standalone) và `apps/api`.
2. Đưa bản build lên VPS.
3. Chạy migration; nếu lỗi thì dừng, phiên bản đang chạy không bị ảnh hưởng vì migration quay lui toàn bộ.
4. Khởi động lại Next.js và NestJS qua trình quản lý tiến trình.
5. Kiểm tra `/api/health`.

## 14. Danh sách quyết định kiến trúc

| # | Quyết định | Nguồn |
|---|---|---|
| D1 | Bộ công nghệ: TypeScript 6.0 (phiên bản chốt trong #16), Next.js 16, NestJS 12, PostgreSQL 18, nginx, pnpm; Docker chỉ khi phát triển; email qua SMTP | ADR-0001 |
| D2 | ORM: TypeORM 1.x; migration chạy bằng CLI; không dùng `synchronize` | ADR-0002 |
| D3 | Monolith mô-đun, client–server, một máy chủ | Mục 1 |
| D4 | Backend: module theo nghiệp vụ, phân lớp Controller → Service → Repository/Entity | Mục 5 |
| D5 | Frontend: module giao diện theo nghiệp vụ; không chứa nghiệp vụ; không dùng Server Actions; dữ liệu từ API do TanStack Query quản lý, không dùng thư viện trạng thái toàn cục khác | Mục 6, ADR-0003 |
| D6 | REST/JSON, tiền tố `/api`, cùng nguồn nên không bật CORS, không đánh phiên bản API; trình duyệt chỉ gọi Next.js, Next.js chuyển tiếp mỏng `/api/*` tới NestJS | Mục 8, ADR-0004 |
| D7 | Kiểm tra đầu vào bằng Zod trong `packages/shared` | Mục 4 |
| D8 | Phiên đăng nhập lưu ở máy chủ, cookie `HttpOnly` | Mục 10 |
| D9 | Mỗi bảng thuộc một module; ghi chéo qua Service; module chỉ đọc được truy vấn trực tiếp | Mục 5.3, 7 |
| D10 | Mượn trả: giao dịch, khóa hồ sơ độc giả và bản sách, partial unique index | Mục 9.2 |
| D11 | Nhật ký kiểm toán và kết quả idempotency ghi tường minh trong cùng giao dịch với thao tác | Mục 5.4 |
| D12 | Email qua Transactional Outbox; tác vụ nền trong tiến trình API | Mục 11 |
| D13 | Không dùng cache server, message broker, microservice | Mục 1.3 |
| D14 | Component giao diện tổ chức theo Atomic Design | Mục 6.4 |
| D15 | Trong mỗi module giao diện tách logic (`api/`, `model/`, `hooks/`) và giao diện (`components/`), màn hình (`screens/`) nối hai phần; chỉ trang, layout và hook gọi API | Mục 6.3 |

Quyết định ảnh hưởng lớn hoặc khó đảo ngược được tách thành ADR khi thay đổi.

## 15. Rủi ro và nợ kỹ thuật

| Rủi ro | Giảm thiểu |
|---|---|
| Một VPS là điểm lỗi đơn | Sao lưu và diễn tập khôi phục (NFR-11); mục tiêu sẵn sàng 99,5% đã tính tới một máy chủ |
| Hai ứng dụng (web, api) tốn công thiết lập trong thời gian 1 tháng | Monorepo và `packages/shared`; dựng khung một lần trong Sprint 0 (#16, #17) |
| Ranh giới module bị phá dần khi gấp tiến độ (gọi thẳng Repository của module khác) | Review theo quy tắc mục 5.3; về sau có thể thêm luật kiểm tra import trong ESLint (#16) |
| Module chỉ đọc truy vấn trực tiếp bảng của module khác nên phụ thuộc cấu trúc bảng | Giới hạn trong `search`, `reports`; có kiểm thử tích hợp ([Kế hoạch kiểm thử](../testing/test-plan.md) mục 3.2) |
| Đổi sang nhiều tiến trình API về sau | Tác vụ nền đã an toàn khi chạy nhiều tiến trình (mục 11); phiên lưu trong cơ sở dữ liệu nên không gắn với một tiến trình |

## 16. Đối chiếu yêu cầu phi chức năng

| Yêu cầu | Mục |
|---|---|
| NFR-01 Hiệu năng | 3, 5.3 (module chỉ đọc), 6.5 (Server Component), 7.2 (index tìm kiếm) |
| NFR-02 Khả năng mở rộng | 11, 15 |
| NFR-03 Tính sẵn sàng | 6.7 (trang lỗi), 12, 13 |
| NFR-04 Độ tin cậy | 5.4 (chống gửi trùng), 9.2, 11 |
| NFR-05 Bảo mật | 5.4, 7.2, 10 |
| NFR-06 Khả năng bảo trì | 1.2, 4, 5, 6.3 (tách logic và giao diện, kiểm thử theo từng phần), 6.4 (component tái sử dụng theo Atomic Design) |
| NFR-07 Tính dễ sử dụng | 6.1, 6.4 (kiểm tra biến thể nội dung), 6.7 |
| NFR-08 Khả năng tiếp cận | 6.4 (style nền đạt tương phản), 6.7 |
| NFR-09 Khả năng quan sát | 5.4, 11, 12 |
| NFR-10 Toàn vẹn dữ liệu | 5.3, 7.2, 9.2, 11 |
| NFR-11 Sao lưu, phục hồi | 12 |

## 17. Để lại cho các issue khác

| Nội dung | Issue |
|---|---|
| Quy ước đặt tên (thư mục, tệp, class, component, biến, giá trị trạng thái, đường dẫn API, trường JSON, bảng, cột, biến môi trường) và quy ước viết mã | #29 — đã xong: [coding-conventions.md](../development/coding-conventions.md) |
| Sơ đồ dữ liệu chi tiết, naming strategy của TypeORM theo #29, kiểu khóa chính, cách tìm kiếm không dấu | #14 — đã xong: [database.md](database.md) |
| Định dạng lỗi, mã trạng thái, phân trang, idempotency, phiên bản trong API | #15 — đã xong: [api-conventions.md](api-conventions.md) |
| Xử lý lỗi theo tầng ở giao diện: bộ gọi HTTP và tầng chuyển tiếp, SDK, TanStack Query, hiển thị lỗi ([Quy ước API](api-conventions.md) mục 11) | #44 (#46 → #49) — đã xong |
| Nhật ký ứng dụng dạng JSON, có mã định danh request và người dùng, không ghi thông tin bí mật (mục 5.4; NFR-09-01, NFR-09-02) | Đã làm cùng #46 (không có issue riêng); gán `accountId` vào nhật ký khi làm xác thực ở Sprint 1 |
| Hiện thực monorepo, công cụ, CI, luật kiểm tra import | #16 — đã xong |
| Docker Compose cho môi trường phát triển | #17 — đã xong: [local-setup.md](../development/local-setup.md) |
| Trình quản lý tiến trình, số VPS, script cài đặt và triển khai | #18 |
| Thư viện component giao diện (làm nền cho atoms), thư viện form, style nền, công cụ thư viện mẫu (ví dụ Storybook), danh sách component đầu tiên theo từng cấp Atomic Design | #19 — công cụ: [ADR-0005](adr/0005-ui-tooling.md); component đầu tiên: `apps/web/src/components/` |
| Công cụ và cách tổ chức kiểm thử | #20 — đã xong: [Kế hoạch kiểm thử](../testing/test-plan.md) |
| Nhà cung cấp email, tên miền | #21 |

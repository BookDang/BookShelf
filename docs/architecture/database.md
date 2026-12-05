# Thiết kế cơ sở dữ liệu — BookShelf

- **Trạng thái:** Đã thống nhất (29/11/2026)
- **Issue:** #32 (sub-issue của #14)
- **Liên quan:** [Kiến trúc tổng thể](overview.md) mục 7 (mô hình khái niệm, nguyên tắc dữ liệu), [ADR-0002](adr/0002-orm.md) (TypeORM), [Quy ước đặt tên và viết mã](../development/coding-conventions.md) mục 7 (tên bảng, cột, ràng buộc)

Tài liệu này chi tiết hóa mô hình khái niệm ở mục 7.1 của overview thành bảng, cột, kiểu và ràng buộc. Entity và migration được viết theo tài liệu này; khi cần thay đổi cấu trúc, sửa tài liệu này trong cùng PR với migration.

## 1. Quyết định chung

| # | Quyết định | Lý do |
|---|---|---|
| DB1 | **Khóa chính** là cột `id` kiểu `integer GENERATED ALWAYS AS IDENTITY` (TypeORM: `@PrimaryGeneratedColumn("identity", { generatedIdentity: "ALWAYS" })`) | Đơn giản; số phiếu mượn đọc được để in và tra cứu tại quầy; JavaScript xử lý `integer` chính xác (với `bigint`, driver `pg` trả về chuỗi); quy mô thư viện còn rất xa giới hạn 2,1 tỷ dòng. `ALWAYS` chặn chèn `id` tay. Không chọn UUID v7: không cần sinh khóa phía ứng dụng, và việc lộ thứ tự `id` không gây rủi ro vì mọi yêu cầu đều kiểm tra quyền ở máy chủ (overview P5, GEN-05) |
| DB2 | **Thời điểm** dùng `timestamptz`; kết nối đặt múi giờ `UTC`. Ngày nghiệp vụ (ngày mượn, hạn trả, báo cáo) tính theo UTC+7 ở Service của API (BP-12) | NFR-10-04 |
| DB3 | **Trạng thái và giá trị liệt kê** lưu `varchar(20)` với giá trị `UPPER_SNAKE_CASE` (quy ước mục 4.2), kèm ràng buộc `CHECK` liệt kê giá trị hợp lệ. Không dùng kiểu `enum` của PostgreSQL | Thêm giá trị chỉ cần sửa `CHECK` trong migration; `ALTER TYPE … ADD VALUE` không chạy được trong giao dịch cùng câu lệnh dùng giá trị mới, trái với `migrationsTransactionMode: "all"` |
| DB4 | **Email** lưu chữ thường, có `CHECK (email = lower(email))`; ứng dụng chuẩn hóa trước khi lưu và khi so khớp | FR mục 4.2: email không phân biệt chữ hoa, chữ thường; ràng buộc duy nhất thường là đủ |
| DB5 | **Không xóa vật lý** dữ liệu có lịch sử (tài khoản, hồ sơ độc giả, đầu sách, bản sách, phiếu mượn, lượt mượn, các bảng lịch sử, nhật ký kiểm toán); loại bỏ bằng trạng thái. Khóa ngoại mặc định `ON DELETE RESTRICT` | NFR-10-02. Khóa ngoại chặn luôn việc xóa đối tượng đã có dữ liệu tham chiếu (BR-02-07, BR-02-09) |
| DB6 | **Cột `version`** (`integer`, TypeORM `@VersionColumn`) cho các bảng được người dùng sửa qua biểu mẫu. Request cập nhật gửi kèm `version`; lệch thì từ chối | GEN-06 |
| DB7 | **Cột `created_at`, `updated_at`** (`timestamptz NOT NULL DEFAULT now()`) cho bảng có dữ liệu được sửa qua nghiệp vụ; mục 4 ghi ở dòng "Cột chung" của từng bảng. Không có `updated_at`: bảng chỉ ghi thêm (lịch sử, nhật ký) và bảng mà mỗi thay đổi đã có cột thời điểm riêng (`sessions.last_activity_at`, `auth_tokens.used_at`/`revoked_at`, `outbox_emails.sent_at`, `loan_items.returned_at`/`lost_at`). `loan_policies` chỉ có `updated_at`: bảng một dòng do migration tạo sẵn (mục 4.17) | Truy vết |
| DB8 | **Khóa ngoại theo vai trò:** khi cột trỏ tới bảng khác với vai trò cụ thể, tên cột là `<vai-trò>_<bảng-số-ít>_id`, ví dụ `changed_by_account_id`, `cancelled_by_account_id`. Khóa ngoại thông thường giữ dạng `<bảng-số-ít>_id` (quy ước mục 7) | Một bảng có thể có nhiều khóa ngoại tới `accounts` (người lập, người hủy) |
| DB9 | **Tên ràng buộc và index** theo quy ước mục 7 (`pk_`, `fk_`, `uq_`, `idx_`, `ck_`). Naming strategy của TypeORM (`snake-naming.strategy.ts`) tự đặt tên cột, khóa chính, khóa ngoại, ràng buộc duy nhất và index thường. **Phải khai báo tay:** tên bảng trong `@Entity("…")`; tên cột của bảng nối trong `@JoinTable({ joinColumn, inverseJoinColumn })`; tên `CHECK` (`@Check("ck_…", …)`). Thiếu thì naming strategy báo lỗi. **Index duy nhất** (kể cả partial) luôn đặt tên tay `@Index("uq_…", …)`; naming strategy không phân biệt được index duy nhất nên sẽ đặt `idx_…`, người review kiểm tra | Tên do TypeORM tự sinh là mã băm khó đọc; tên bảng số nhiều và tên cột bảng nối dạng `<bảng-số-ít>_id` không suy ra tự động được |
| DB10 | **Ràng buộc chéo bảng** không biểu diễn được bằng ràng buộc của PostgreSQL (email không trùng giữa tài khoản và hồ sơ độc giả — BR-04-11; luôn còn một quản trị viên hoạt động — BR-01-12) được kiểm tra ở Service trong giao dịch, có khóa: `pg_advisory_xact_lock(hashtext(email))` trước khi kiểm tra email; khóa các tài khoản quản trị viên hoạt động trước khi khóa hoặc đổi vai trò | Tránh hai thao tác đồng thời cùng vượt qua kiểm tra |
| DB11 | **Quan hệ một đối tượng trong entity** (`@ManyToOne`, `@OneToOne`) khai báo kiểu `Relation<Entity>`, ví dụ `account: Relation<Account>`. ESLint báo lỗi nếu thiếu. Quan hệ dạng mảng (`@OneToMany`, `@ManyToMany`) viết bình thường | API chạy ESM (NestJS 12). Khi hai tệp entity import lẫn nhau, kiểu khai báo thẳng bằng class được ghi vào metadata ngay lúc nạp tệp, trước khi class kia được khởi tạo, gây lỗi `Cannot access '<Entity>' before initialization` tùy thứ tự nạp. `Relation<…>` làm metadata ghi `Object`, nạp theo thứ tự nào cũng chạy |

## 2. Danh sách bảng theo module và sprint

| Bảng | Module sở hữu | Ý nghĩa | Tạo ở |
|---|---|---|---|
| `accounts` | `auth` | Tài khoản đăng nhập | **Sprint 1** (migration đầu tiên, #34) |
| `sessions` | `auth` | Phiên đăng nhập | **Sprint 1** |
| `auth_tokens` | `auth` | Token kích hoạt và khôi phục mật khẩu | **Sprint 1** |
| `audit_logs` | `common` | Nhật ký kiểm toán | **Sprint 1** |
| `outbox_emails` | `mail` | Email chờ gửi | **Sprint 1** |
| `publishers`, `authors`, `categories` | `catalog` | Danh mục phụ | Sprint 2 |
| `titles`, `authors_titles`, `categories_titles` | `catalog` | Đầu sách và liên kết nhiều–nhiều | Sprint 2 |
| `locations`, `copies`, `copy_status_changes` | `inventory` | Vị trí, bản sách, lịch sử trạng thái bản sách | Sprint 2 |
| `members`, `member_status_changes` | `members` | Hồ sơ độc giả, lịch sử trạng thái thành viên | Sprint 3 |
| `loans`, `loan_items` | `loans` | Phiếu mượn, lượt mượn | Sprint 4 |
| `idempotency_keys` | `common` | Kết quả của yêu cầu đã xử lý | Sprint 4 |
| `loan_policies`, `loan_policy_changes` | `loan-policies` | Chính sách mượn trả và các lần thay đổi | Sprint 7. Trước đó Sprint 4 dùng giá trị mặc định trong cấu hình ([project-status](../project-status.md) mục 4.2) |

Ngoài bảng, migration đầu tiên còn bật extension `unaccent`, `pg_trgm`, tạo hàm `normalize_search_text` (mục 5) và cấp quyền cho tài khoản app (mục 6).

`outbox_emails` thuộc Sprint 1 vì kích hoạt tài khoản (US-01-11) và khởi tạo quản trị viên đầu tiên (US-01-12) gửi email qua outbox (overview mục 11).

## 3. Sơ đồ quan hệ

Sơ đồ chia theo nhóm module để dễ đọc. Mọi bảng có cột `id` là khóa chính (DB1); `FK` là khóa ngoại, `UK` là ràng buộc duy nhất.

### 3.1. Tài khoản, nhật ký, email (`auth`, `common`, `mail`)

```mermaid
erDiagram
  accounts ||--o{ sessions : "có"
  accounts ||--o{ auth_tokens : "có"
  accounts |o--o{ audit_logs : "thực hiện"
  accounts |o--o{ outbox_emails : "nhận"
  accounts ||--o{ idempotency_keys : "gửi"

  accounts {
    int id PK
    varchar email UK
    varchar full_name
    varchar role
    varchar status
    varchar password_hash
    timestamptz activated_at
    smallint failed_login_count
    timestamptz first_failed_login_at
    timestamptz login_blocked_until
  }
  sessions {
    int id PK
    int account_id FK
    varchar token_hash UK
    timestamptz last_activity_at
    timestamptz expires_at
  }
  auth_tokens {
    int id PK
    int account_id FK
    varchar purpose
    varchar token_hash UK
    timestamptz expires_at
    timestamptz used_at
    timestamptz revoked_at
  }
  audit_logs {
    int id PK
    int actor_account_id FK
    varchar action
    varchar entity_type
    int entity_id
    jsonb old_value
    jsonb new_value
  }
  outbox_emails {
    int id PK
    int account_id FK
    varchar recipient_email
    varchar status
    smallint attempt_count
    timestamptz next_attempt_at
  }
  idempotency_keys {
    int id PK
    int account_id FK
    varchar request_key
    varchar request_hash
    jsonb response_body
  }
```

### 3.2. Danh mục và kho sách (`catalog`, `inventory`)

```mermaid
erDiagram
  publishers |o--o{ titles : "xuất bản"
  titles ||--o{ authors_titles : ""
  authors ||--o{ authors_titles : ""
  titles ||--o{ categories_titles : ""
  categories ||--o{ categories_titles : ""
  titles ||--o{ copies : "có"
  locations |o--o{ copies : "chứa"
  copies ||--o{ copy_status_changes : "thay đổi trạng thái"

  titles {
    int id PK
    varchar name
    int publisher_id FK
    smallint publication_year
    varchar isbn UK
    varchar status
  }
  authors {
    int id PK
    varchar name
  }
  categories {
    int id PK
    varchar name UK
  }
  publishers {
    int id PK
    varchar name
  }
  authors_titles {
    int author_id PK
    int title_id PK
  }
  categories_titles {
    int category_id PK
    int title_id PK
  }
  locations {
    int id PK
    varchar name UK
  }
  copies {
    int id PK
    int title_id FK
    varchar copy_code UK
    int location_id FK
    varchar status
  }
  copy_status_changes {
    int id PK
    int copy_id FK
    varchar from_status
    varchar to_status
    varchar reason
    int changed_by_account_id FK
    timestamptz changed_at
  }
```

### 3.3. Độc giả, mượn trả, chính sách (`members`, `loans`, `loan-policies`)

```mermaid
erDiagram
  accounts |o--o| members : "liên kết"
  members ||--o{ member_status_changes : "thay đổi trạng thái"
  members ||--o{ loans : "mượn"
  loans ||--|{ loan_items : "gồm"
  copies ||--o{ loan_items : "được mượn"
  loans |o--o| loans : "chuyển từ"
  loan_policies ||--o{ loan_policy_changes : "thay đổi"

  members {
    int id PK
    varchar member_code UK
    varchar full_name
    varchar phone
    varchar email UK
    varchar status
    int account_id FK, UK
  }
  member_status_changes {
    int id PK
    int member_id FK
    varchar from_status
    varchar to_status
    varchar reason
    int changed_by_account_id FK
  }
  loans {
    int id PK
    int member_id FK
    int created_by_account_id FK
    timestamptz borrowed_at
    timestamptz due_at
    varchar status
    int transferred_from_loan_id FK, UK
  }
  loan_items {
    int id PK
    int loan_id FK
    int copy_id FK
    varchar status
    timestamptz returned_at
    timestamptz lost_at
    boolean is_overdue_on_return
  }
  loan_policies {
    int id PK
    smallint max_active_loans
    smallint loan_period_days
  }
  loan_policy_changes {
    int id PK
    smallint old_max_active_loans
    smallint new_max_active_loans
    smallint old_loan_period_days
    smallint new_loan_period_days
    int changed_by_account_id FK
  }
```

Sơ đồ chỉ ghi các cột chính; danh sách đầy đủ ở mục 4. Các khóa ngoại tới `accounts` ghi người thực hiện (`created_by_account_id`, `changed_by_account_id`…) không vẽ để sơ đồ gọn.

## 4. Chi tiết từng bảng

Ký hiệu: **NN** = `NOT NULL`. Cột `created_at`, `updated_at`, `version` theo DB6, DB7 được ghi ở cột "Cột chung" của từng bảng.

### 4.1. `accounts` (Sprint 1)

| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `integer` | PK | BR-01-01 |
| `email` | `varchar(254)` | NN, `uq_accounts_email`, `ck_accounts_email_lowercase` | BR-01-02; DB4 |
| `full_name` | `varchar(100)` | | Họ tên nhân viên (FR mục 4.4). Tài khoản độc giả để trống, hiển thị họ tên trong hồ sơ độc giả |
| `role` | `varchar(20)` | NN, `ck_accounts_role`: `ADMIN`, `LIBRARIAN`, `MEMBER` | BR-01-08 |
| `status` | `varchar(20)` | NN, mặc định `PENDING_ACTIVATION`, `ck_accounts_status`: `PENDING_ACTIVATION`, `ACTIVE`, `LOCKED` | BR mục 2.4 |
| `password_hash` | `varchar(255)` | | Chuỗi Argon2id; trống cho tới khi kích hoạt (BR-01-11) |
| `activated_at` | `timestamptz` | | Mở khóa tài khoản chưa từng kích hoạt thì về `PENDING_ACTIVATION`, đã kích hoạt thì về `ACTIVE` |
| `failed_login_count` | `smallint` | NN, mặc định 0 | NFR-05-03 |
| `first_failed_login_at` | `timestamptz` | | Đầu cửa sổ 15 phút đếm lần sai |
| `login_blocked_until` | `timestamptz` | | Bị chặn đăng nhập tới thời điểm này |

**Cột chung:** `created_at`, `updated_at`, `version`.

**Ràng buộc khác:**

- `ck_accounts_staff_full_name`: `role = 'MEMBER' OR full_name IS NOT NULL`.
- `ck_accounts_active_password`: `status <> 'ACTIVE' OR password_hash IS NOT NULL`.

Quy tắc chỉ kiểm tra được ở Service: quản trị viên hoạt động cuối cùng (BR-01-12, DB10); vai trò tài khoản độc giả không đổi (BR-01-09).

### 4.2. `sessions` (Sprint 1)

| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `integer` | PK | |
| `account_id` | `integer` | NN, `fk_sessions_account_id` | |
| `token_hash` | `varchar(64)` | NN, `uq_sessions_token_hash` | SHA-256 dạng hex của token ngẫu nhiên 256 bit; cookie giữ token gốc (overview mục 10) |
| `created_at` | `timestamptz` | NN | |
| `last_activity_at` | `timestamptz` | NN | |
| `expires_at` | `timestamptz` | NN, `idx_sessions_expires_at` | `last_activity_at` cộng thời gian không hoạt động theo vai trò: 30 phút nhân viên, 7 ngày độc giả (NFR-05-04); cập nhật khi có hoạt động |

**Index:** `idx_sessions_account_id` (hủy mọi phiên của một tài khoản).

Phiên là dữ liệu tạm: đăng xuất, đổi mật khẩu, khóa tài khoản, đổi email thì **xóa dòng**; tác vụ dọn dữ liệu xóa phiên hết hạn (overview mục 11).

### 4.3. `auth_tokens` (Sprint 1)

| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `integer` | PK | |
| `account_id` | `integer` | NN, `fk_auth_tokens_account_id` | |
| `purpose` | `varchar(20)` | NN, `ck_auth_tokens_purpose`: `ACTIVATION`, `PASSWORD_RESET` | |
| `token_hash` | `varchar(64)` | NN, `uq_auth_tokens_token_hash` | Chỉ lưu mã băm (NFR-05-05) |
| `created_at` | `timestamptz` | NN | |
| `expires_at` | `timestamptz` | NN | 72 giờ (kích hoạt), 30 phút (khôi phục) |
| `used_at` | `timestamptz` | | Dùng một lần |
| `revoked_at` | `timestamptz` | | Vô hiệu khi cấp token mới cùng mục đích hoặc khi đổi email (BR-01-14) |

**Index:** `uq_auth_tokens_active` — `UNIQUE (account_id, purpose) WHERE used_at IS NULL AND revoked_at IS NULL`. Mỗi tài khoản có tối đa một token còn dùng được cho mỗi mục đích: Service phải vô hiệu token cũ trước khi cấp token mới, nếu quên thì cơ sở dữ liệu chặn.

### 4.4. `audit_logs` (Sprint 1)

| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `integer` | PK | |
| `actor_account_id` | `integer` | `fk_audit_logs_actor_account_id` | Người thực hiện; trống khi thao tác do công cụ vận hành (khởi tạo quản trị viên đầu tiên) hoặc đăng nhập sai bằng email không tồn tại |
| `action` | `varchar(50)` | NN | Mã thao tác `UPPER_SNAKE_CASE`, ví dụ `ACCOUNT_LOCKED`, `LOAN_CREATED`; danh sách theo NFR-05-08, chốt khi hiện thực từng thao tác |
| `entity_type` | `varchar(50)` | NN | Tên bảng của đối tượng, ví dụ `accounts`, `loans` |
| `entity_id` | `integer` | | |
| `old_value` | `jsonb` | | Giá trị trước; không chứa mật khẩu, mã băm, token (NFR-09-02) |
| `new_value` | `jsonb` | | Giá trị sau; với đăng nhập sai, chứa email đã nhập |
| `created_at` | `timestamptz` | NN, `idx_audit_logs_created_at` | |

**Index:** `idx_audit_logs_entity` trên `(entity_type, entity_id)`.

Tài khoản app chỉ có quyền `SELECT`, `INSERT` trên bảng này (mục 6), nên nhật ký không sửa, xóa được qua ứng dụng (NFR-05-08). Lưu tối thiểu 1 năm; không có tác vụ tự xóa.

### 4.5. `outbox_emails` (Sprint 1)

| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `integer` | PK | |
| `account_id` | `integer` | `fk_outbox_emails_account_id` | Tài khoản nhận, nếu có |
| `recipient_email` | `varchar(254)` | NN | |
| `subject` | `varchar(255)` | NN | |
| `body` | `text` | | Nội dung email, có thể chứa liên kết kích hoạt hoặc khôi phục |
| `status` | `varchar(20)` | NN, mặc định `PENDING`, `ck_outbox_emails_status`: `PENDING`, `SENT`, `FAILED` | |
| `attempt_count` | `smallint` | NN, mặc định 0 | Số lần đã gửi: lần đầu và 3 lần thử lại trong vòng 30 phút (NFR-04-05) |
| `next_attempt_at` | `timestamptz` | NN, mặc định `now()` | |
| `last_error` | `varchar(1000)` | | |
| `created_at` | `timestamptz` | NN | |
| `sent_at` | `timestamptz` | | |

**Ràng buộc:** `ck_outbox_emails_body_cleared`: `status = 'PENDING' OR body IS NULL`. Nội dung email chứa liên kết dùng được, trong khi cơ sở dữ liệu chỉ được giữ mã băm của token (overview mục 10). Vì vậy khi email chuyển sang `SENT` hoặc `FAILED`, tác vụ gửi phải xóa `body` trong cùng câu lệnh cập nhật; ràng buộc này chặn việc quên xóa.

**Index:** `idx_outbox_emails_pending` trên `next_attempt_at` `WHERE status = 'PENDING'` (tác vụ lấy việc bằng `FOR UPDATE SKIP LOCKED`).

### 4.6. `publishers`, `authors`, `categories` (Sprint 2)

| Bảng | Cột riêng | Ràng buộc | Cột chung |
|---|---|---|---|
| `publishers` | `name varchar(200)` NN | | `created_at`, `updated_at`, `version` |
| `authors` | `name varchar(200)` NN | `idx_authors_search` (mục 5) | `created_at`, `updated_at`, `version` |
| `categories` | `name varchar(100)` NN | `uq_categories_name` trên `lower(name)` (BR-02-10, NFR-10-01) | `created_at`, `updated_at`, `version` |

Tên tác giả và nhà xuất bản được phép trùng (hai người cùng tên). Bảng `publishers` tạo ở Sprint 2 vì đầu sách tham chiếu nhà xuất bản; màn hình quản lý nhà xuất bản (US-02-07) làm ở Sprint 7.

### 4.7. `titles` (Sprint 2)

| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `integer` | PK | Mã định danh đầu sách (BR-02-01) |
| `name` | `varchar(500)` | NN, `idx_titles_search` (mục 5) | Tên sách (BR-02-02) |
| `publisher_id` | `integer` | `fk_titles_publisher_id` | |
| `publication_year` | `smallint` | `ck_titles_publication_year`: `publication_year >= 1000` | Giới hạn trên (năm hiện tại) kiểm tra ở ứng dụng |
| `isbn` | `varchar(13)` | `uq_titles_isbn`, `ck_titles_isbn_format`: `isbn ~ '^([0-9]{9}[0-9X]\|[0-9]{13})$'` | Đã chuẩn hóa: bỏ gạch ngang và khoảng trắng; số kiểm tra kiểm ở ứng dụng (BR-02-12, BR-02-13) |
| `description` | `varchar(5000)` | | |
| `cover_image_path` | `varchar(255)` | | Đường dẫn ảnh bìa trên đĩa (US-02-08, mức Could; overview mục 7.2) |
| `status` | `varchar(20)` | NN, mặc định `ACTIVE`, `ck_titles_status`: `ACTIVE`, `DISCONTINUED` | BR mục 2.4 |

**Cột chung:** `created_at`, `updated_at`, `version`.

Đầu sách chưa có bản sách và giao dịch thì được xóa (BR-02-07); khóa ngoại từ `copies` chặn xóa đầu sách đã có bản sách.

### 4.8. `authors_titles`, `categories_titles` (Sprint 2)

| Bảng | Cột | Ràng buộc |
|---|---|---|
| `authors_titles` | `author_id`, `title_id` | `pk_authors_titles (author_id, title_id)`; `fk_authors_titles_author_id` (`RESTRICT`, BR-02-09); `fk_authors_titles_title_id` (`ON DELETE CASCADE`); `idx_authors_titles_title_id` |
| `categories_titles` | `category_id`, `title_id` | `pk_categories_titles (category_id, title_id)`; `fk_categories_titles_category_id` (`RESTRICT`, BR-02-09); `fk_categories_titles_title_id` (`ON DELETE CASCADE`); `idx_categories_titles_title_id` |

`CASCADE` phía đầu sách để khi xóa đầu sách chưa có lịch sử (BR-02-07) thì các liên kết đi theo; phía tác giả, thể loại giữ `RESTRICT` để không xóa được tác giả, thể loại đang dùng.

### 4.9. `locations` (Sprint 2)

| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `integer` | PK | |
| `name` | `varchar(100)` | NN, `uq_locations_name` trên `lower(name)` | Ví dụ "Kệ A1" |

**Cột chung:** `created_at`, `updated_at`, `version`.

### 4.10. `copies` (Sprint 2)

| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `integer` | PK | |
| `title_id` | `integer` | NN, `fk_copies_title_id` | Không đổi sau khi tạo (BR-03-02) |
| `copy_code` | `varchar(50)` | NN, `uq_copies_copy_code`, `ck_copies_copy_code_format`: `copy_code ~ '^[A-Za-z0-9-]{1,50}$'` | BR-03-03; cách tự sinh chốt ở Sprint 2 |
| `location_id` | `integer` | `fk_copies_location_id` | |
| `status` | `varchar(20)` | NN, mặc định `AVAILABLE`, `ck_copies_status`: `AVAILABLE`, `ON_LOAN`, `DAMAGED`, `LOST`, `WITHDRAWN` | BR mục 2.3 |
| `condition_note` | `varchar(255)` | | Ghi chú tình trạng vật lý |

**Cột chung:** `created_at`, `updated_at`, `version`.

**Ràng buộc:** `ck_copies_location`: `status = 'WITHDRAWN' OR location_id IS NOT NULL` (BR-03-04).

**Index:** `idx_copies_title_id_status` (đếm bản sẵn có, có thể mượn theo đầu sách — BR-03-07); `idx_copies_location_id`.

Chuyển trạng thái hợp lệ (BR-03-12) kiểm tra ở `InventoryService`; cơ sở dữ liệu chỉ chặn giá trị không hợp lệ.

### 4.11. `copy_status_changes` (Sprint 2)

| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `integer` | PK | |
| `copy_id` | `integer` | NN, `fk_copy_status_changes_copy_id`, `idx_copy_status_changes_copy_id` | |
| `from_status` | `varchar(20)` | `ck_copy_status_changes_from_status` (5 giá trị như `copies.status`) | Trống khi nhập bản sách mới |
| `to_status` | `varchar(20)` | NN, `ck_copy_status_changes_to_status` | |
| `reason` | `varchar(255)` | | Bắt buộc với thay đổi thủ công, kiểm tra ở ứng dụng (BR-03-15) |
| `changed_by_account_id` | `integer` | NN, `fk_copy_status_changes_changed_by_account_id` | |
| `changed_at` | `timestamptz` | NN | |

Chỉ ghi thêm, không sửa, không xóa (BR-03-14).

### 4.12. `members` (Sprint 3)

| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `integer` | PK | |
| `member_code` | `varchar(20)` | NN, `uq_members_member_code` | Hệ thống cấp, không đổi (BR-04-01, BR-04-09); định dạng chốt ở Sprint 3 |
| `full_name` | `varchar(100)` | NN, `idx_members_search` (mục 5) | |
| `birth_date` | `date` | | |
| `phone` | `varchar(16)` | NN, `ck_members_phone_format`: `phone ~ '^\+?[0-9]{9,15}$'`, `idx_members_phone` | FR mục 4.5 |
| `email` | `varchar(254)` | `uq_members_email`, `ck_members_email_lowercase` | Không bắt buộc (BR-04-11); DB4 |
| `address` | `varchar(255)` | | |
| `status` | `varchar(20)` | NN, mặc định `ACTIVE`, `ck_members_status`: `ACTIVE`, `SUSPENDED`, `EXPIRED` | BR mục 2.4 |
| `account_id` | `integer` | `fk_members_account_id`, `uq_members_account_id` | Liên kết tối đa một tài khoản, lưu ở hồ sơ (BR-01-09; overview mục 5.3 quy tắc 6) |

**Cột chung:** `created_at`, `updated_at`, `version`.

**Ràng buộc:** `ck_members_account_email`: `account_id IS NULL OR email IS NOT NULL` (hồ sơ có tài khoản phải có email — FR mục 4.5).

Email của tài khoản độc giả bằng email của hồ sơ (BR-01-10) và email không trùng giữa hồ sơ với tài khoản khác (BR-04-11) kiểm tra ở Service (DB10).

### 4.13. `member_status_changes` (Sprint 3)

| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `integer` | PK | |
| `member_id` | `integer` | NN, `fk_member_status_changes_member_id`, `idx_member_status_changes_member_id` | |
| `from_status` | `varchar(20)` | NN, `ck_member_status_changes_from_status` | |
| `to_status` | `varchar(20)` | NN, `ck_member_status_changes_to_status` | |
| `reason` | `varchar(255)` | NN | BR-04-08 |
| `changed_by_account_id` | `integer` | NN, `fk_member_status_changes_changed_by_account_id` | |
| `changed_at` | `timestamptz` | NN | |

Bảng riêng thay vì chỉ dùng nhật ký kiểm toán, giống `copy_status_changes`: lịch sử trạng thái là dữ liệu nghiệp vụ hiển thị cho thủ thư, có kiểu chặt chẽ; nhật ký kiểm toán vẫn ghi thao tác theo NFR-05-08.

### 4.14. `loans` (Sprint 4)

| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `integer` | PK | Số phiếu mượn hiển thị và in |
| `member_id` | `integer` | NN, `fk_loans_member_id` | BR-05-02 |
| `created_by_account_id` | `integer` | NN, `fk_loans_created_by_account_id` | Thủ thư lập phiếu (BR-05-11); với phiếu tạo khi chuyển phiếu là người chuyển |
| `borrowed_at` | `timestamptz` | NN | Thời điểm xác nhận (BR-05-14) |
| `due_at` | `timestamptz` | NN | 23:59:59 theo UTC+7 của ngày hạn trả (BR-05-07) |
| `status` | `varchar(20)` | NN, mặc định `OPEN`, `ck_loans_status`: `OPEN`, `COMPLETED`, `CANCELLED` | Quy ước mục 4.2 |
| `completed_at` | `timestamptz` | | |
| `cancelled_at` | `timestamptz` | | BR-05-16 |
| `cancelled_by_account_id` | `integer` | `fk_loans_cancelled_by_account_id` | |
| `cancel_reason` | `varchar(255)` | | |
| `transferred_from_loan_id` | `integer` | `fk_loans_transferred_from_loan_id`, `uq_loans_transferred_from_loan_id` | Phiếu gốc khi chuyển phiếu (BR-05-19) |
| `transfer_reason` | `varchar(255)` | | |

**Cột chung:** `created_at`, `updated_at`. Không có `version`: thao tác trên phiếu dùng khóa dòng (ADR-0002 quy ước 3), không có biểu mẫu sửa phiếu (BR-05-15).

**Ràng buộc:**

- `ck_loans_due_after_borrowed`: `due_at > borrowed_at` (BR-05-08).
- `ck_loans_cancellation`: `(status = 'CANCELLED') = (cancelled_at IS NOT NULL AND cancelled_by_account_id IS NOT NULL AND cancel_reason IS NOT NULL)`.
- `ck_loans_completion`: `(status = 'COMPLETED') = (completed_at IS NOT NULL)`.
- `ck_loans_transfer_reason`: `transferred_from_loan_id IS NULL OR transfer_reason IS NOT NULL`.

**Index:** `idx_loans_member_id_status` (giới hạn mượn, sách quá hạn, lịch sử của độc giả).

### 4.15. `loan_items` (Sprint 4)

| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `integer` | PK | |
| `loan_id` | `integer` | NN, `fk_loan_items_loan_id` | |
| `copy_id` | `integer` | NN, `fk_loan_items_copy_id`, `idx_loan_items_copy_id` | |
| `status` | `varchar(20)` | NN, mặc định `ON_LOAN`, `ck_loan_items_status`: `ON_LOAN`, `RETURNED`, `LOST`, `CANCELLED`, `TRANSFERRED` | BR mục 2.4 |
| `returned_at` | `timestamptz` | | Thời điểm xác nhận trả (BR-06-13) |
| `return_condition` | `varchar(20)` | `ck_loan_items_return_condition`: `USABLE`, `DAMAGED` | BR-06-11 |
| `is_overdue_on_return` | `boolean` | | Đúng hạn hay quá hạn khi trả (BR mục 2.4, BR-06-05) |
| `lost_at` | `timestamptz` | | Thời điểm ghi nhận mất |
| `processed_by_account_id` | `integer` | `fk_loan_items_processed_by_account_id` | Thủ thư ghi nhận trả hoặc mất (BR-06-11) |
| `note` | `varchar(255)` | | Mô tả; bắt buộc khi hư hỏng hoặc mất (FR mục 4.9) |

Lượt mượn không có cột chung riêng: thời điểm tạo là `loans.borrowed_at`.

**Ràng buộc:**

- `uq_loan_items_loan_id_copy_id`: một bản sách không lặp trong một phiếu (BR-05-09).
- `uq_loan_items_active_copy`: `UNIQUE (copy_id) WHERE status = 'ON_LOAN'` — một bản sách chỉ có tối đa một lượt mượn đang hiệu lực (BR-03-05). Lớp bảo vệ thứ hai sau khóa dòng (ADR-0002, overview mục 9.2).
- `ck_loan_items_returned`: `status <> 'RETURNED' OR (returned_at IS NOT NULL AND return_condition IS NOT NULL AND is_overdue_on_return IS NOT NULL AND processed_by_account_id IS NOT NULL)`.
- `ck_loan_items_lost`: `status <> 'LOST' OR (lost_at IS NOT NULL AND processed_by_account_id IS NOT NULL)`.
- `ck_loan_items_note`: `NOT (status = 'LOST' OR return_condition = 'DAMAGED') OR note IS NOT NULL`.

### 4.16. `idempotency_keys` (Sprint 4)

| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `integer` | PK | |
| `account_id` | `integer` | NN, `fk_idempotency_keys_account_id` | Người gửi yêu cầu |
| `request_key` | `varchar(100)` | NN | Giá trị header `Idempotency-Key` (NFR-04-02) |
| `endpoint` | `varchar(100)` | NN | Phương thức và đường dẫn, ví dụ `POST /api/loans` |
| `request_hash` | `varchar(64)` | NN | SHA-256 của nội dung request; cùng khóa khác nội dung thì từ chối |
| `response_status` | `smallint` | NN | |
| `response_body` | `jsonb` | NN | |
| `created_at` | `timestamptz` | NN, `idx_idempotency_keys_created_at` | Xóa sau 24 giờ (overview mục 11) |

**Ràng buộc:** `uq_idempotency_keys_account_id_request_key`. Định dạng khóa và cách trả lại kết quả cũ: [quy ước API](api-conventions.md) mục 8.

### 4.17. `loan_policies`, `loan_policy_changes` (Sprint 7)

`loan_policies` chỉ có một dòng:

| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `integer` | PK, `ck_loan_policies_single_row`: `id = 1` | Ngoại lệ của DB1: khóa cố định, không tự tăng |
| `max_active_loans` | `smallint` | NN, `ck_loan_policies_max_active_loans`: từ 1 đến 50 | BP-01 (FR mục 4.12) |
| `loan_period_days` | `smallint` | NN, `ck_loan_policies_loan_period_days`: từ 1 đến 180 | BP-02 |

**Cột chung:** `updated_at`, `version`. Migration tạo bảng chèn sẵn dòng với giá trị mặc định 5 bản, 14 ngày (BP-01, BP-02; chờ OI-01).

`loan_policy_changes` ghi mỗi lần thay đổi (FR mục 4.12): `id`, `old_max_active_loans`, `new_max_active_loans`, `old_loan_period_days`, `new_loan_period_days` (đều `smallint NN`), `changed_by_account_id` (`integer NN`, `fk_loan_policy_changes_changed_by_account_id`), `changed_at` (`timestamptz NN`).

## 5. Tìm kiếm không dấu

**Cách làm:** hàm bọc bất biến quanh `unaccent`, dùng trong **index biểu thức** `pg_trgm`. Không thêm cột tìm kiếm đã chuẩn hóa.

```sql
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- unaccent() is only STABLE, so it cannot be used in an index. Pinning the
-- dictionary and schema makes the wrapper safe to declare IMMUTABLE.
CREATE FUNCTION normalize_search_text(input text) RETURNS text
  LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT
  RETURN lower(public.unaccent('public.unaccent'::regdictionary, input));

-- Sprint 2
CREATE INDEX idx_titles_search ON titles USING gin (normalize_search_text(name) gin_trgm_ops);
```

**Truy vấn** (Sprint 6): `WHERE normalize_search_text(name) LIKE '%' || normalize_search_text($1) || '%'`. Từ khóa người dùng được thoát ký tự `%`, `_`, `\` trước khi ghép, và luôn truyền qua tham số (ADR-0002 quy ước 7). Sắp xếp theo mức độ phù hợp dùng `word_similarity()` của `pg_trgm`.

**Áp dụng cho:** `titles.name` (`idx_titles_search`), `authors.name` (`idx_authors_search`), `members.full_name` (`idx_members_search`).

| Phương án | Ưu điểm | Nhược điểm | Chọn |
|---|---|---|---|
| Hàm bọc bất biến và index biểu thức | Không thêm cột, không phải đồng bộ dữ liệu; một hàm dùng cho mọi bảng; truy vấn và index dùng cùng một hàm nên luôn khớp | Phải viết đúng biểu thức trong truy vấn thì index mới được dùng; nếu từ điển `unaccent` thay đổi phải `REINDEX` | ✅ |
| Cột tìm kiếm đã chuẩn hóa (cột sinh tự động) | Truy vấn đơn giản | Thêm cột ở mỗi bảng; cột sinh tự động vẫn cần hàm bất biến như trên | |

**Kiểm chứng** trong #34: kiểm thử tự động xác nhận `normalize_search_text('Đắc Nhân Tâm') LIKE '%' || normalize_search_text('dac nhan tam') || '%'`.

## 6. Tài khoản cơ sở dữ liệu và quyền

Theo overview mục 7.2, ứng dụng dùng hai tài khoản PostgreSQL với tên cố định ở mọi môi trường; mật khẩu khác nhau theo môi trường và nằm ngoài repo (NFR-05-12).

| Tài khoản | Dùng bởi | Quyền |
|---|---|---|
| `bookshelf_migrator` | TypeORM CLI khi chạy migration (bước triển khai riêng — ADR-0002 quy ước 2) | Sở hữu cơ sở dữ liệu và mọi đối tượng trong schema `public`; được chạy DDL |
| `bookshelf_app` | Ứng dụng NestJS | `SELECT`, `INSERT`, `UPDATE`, `DELETE` trên bảng; dùng sequence; gọi hàm. **Không** có quyền DDL. Trên `audit_logs` chỉ `SELECT`, `INSERT`. Không có quyền trên bảng lịch sử migration của TypeORM (`typeorm_migrations`) và sequence của nó |

**Tạo tài khoản** cần quyền superuser, làm một lần cho mỗi môi trường, ngoài migration. Mọi môi trường chạy cùng một tệp `infra/database/create-database.sql` bằng psql, mật khẩu truyền qua biến `migrator_password`, `app_password`, để các môi trường không lệch nhau. Nội dung tệp:

```sql
CREATE ROLE bookshelf_migrator LOGIN PASSWORD '...';
CREATE ROLE bookshelf_app LOGIN PASSWORD '...';
CREATE DATABASE bookshelf OWNER bookshelf_migrator;
-- In the bookshelf database: only the owner may create objects in public
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO bookshelf_app;
```

| Môi trường | Ai tạo | Issue |
|---|---|---|
| Máy phát triển | Script khởi tạo của container PostgreSQL (`infra/docker/postgres-init.sh`); mật khẩu từ OpenBao, do OpenBao Agent đưa vào qua Compose secret ([ADR-0006](adr/0006-dev-secret-management.md), [local-setup.md](../development/local-setup.md) mục 5) | #17, #81 |
| CI | Bước chuẩn bị trong workflow, trước khi chạy migration | #33 |
| Môi trường kiểm thử và môi trường thật trên VPS | Script cài đặt | #18 |

**Cấp quyền trong migration đầu tiên** (#34), chạy bằng `bookshelf_migrator`. Nhờ `ALTER DEFAULT PRIVILEGES`, bảng do migration sau tạo ra tự có quyền cho `bookshelf_app`, không phải cấp lại:

```sql
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO bookshelf_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO bookshelf_app;
-- Tables created earlier in this same migration
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO bookshelf_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO bookshelf_app;
-- NFR-05-08: the audit log cannot be changed through the application
REVOKE UPDATE, DELETE ON audit_logs FROM bookshelf_app;
-- The app never touches the migration history (name set in database-options.ts).
-- TypeORM creates that table with a SERIAL id, so its sequence was granted above too.
REVOKE ALL ON typeorm_migrations FROM bookshelf_app;
REVOKE ALL ON SEQUENCE typeorm_migrations_id_seq FROM bookshelf_app;
```

Quyền `EXECUTE` trên hàm mặc định cấp cho `PUBLIC` nên `normalize_search_text` dùng được ngay.

## 7. Đối chiếu yêu cầu

| Yêu cầu | Đáp ứng ở |
|---|---|
| NFR-10-01: duy nhất ở tầng lưu trữ (mã tài khoản, email, mã đầu sách, ISBN, mã bản sách, mã thành viên, tên thể loại) | Khóa chính; `uq_accounts_email`, `uq_members_email`; `uq_titles_isbn`; `uq_copies_copy_code`; `uq_members_member_code`; `uq_categories_name` |
| NFR-10-02: không xóa vật lý dữ liệu có lịch sử | DB5; trạng thái ở `accounts`, `members`, `titles`, `copies`, `loans`, `loan_items` |
| NFR-10-04: thời điểm kèm múi giờ | DB2 |
| NFR-10-05: quan hệ ràng buộc ở tầng lưu trữ (bản sách – đầu sách, lượt mượn – phiếu mượn – bản sách – độc giả, tài khoản – hồ sơ độc giả) | `fk_copies_title_id`; `fk_loan_items_loan_id`, `fk_loan_items_copy_id`, `fk_loans_member_id`; `fk_members_account_id` |
| BR-03-05: một bản sách tối đa một lượt mượn đang hiệu lực | `uq_loan_items_active_copy` |
| BR mục 2.3, 2.4: trạng thái | `CHECK` trạng thái của từng bảng |
| GEN-06: chống ghi đè | DB6 |
| NFR-05-01, NFR-05-05, overview mục 10: chỉ lưu mã băm | `accounts.password_hash`, `sessions.token_hash`, `auth_tokens.token_hash`; `ck_outbox_emails_body_cleared` |
| NFR-05-08: nhật ký kiểm toán không sửa, xóa được qua ứng dụng | Mục 6 |
| FR mục 4.10: tìm kiếm không dấu | Mục 5 |

## 8. Làm việc với migration

**Chuẩn bị:** PostgreSQL đang chạy với hai tài khoản ở mục 6 (#17 dựng sẵn khi phát triển); `apps/api/.env` có `DATABASE_MIGRATOR_URL` (xem `apps/api/.env.example`).

**Lệnh**, chạy trong `apps/api` (từ thư mục gốc thì thêm `pnpm --filter @bookshelf/api`):

| Lệnh | Việc |
|---|---|
| `pnpm migration:generate <TênPascalCase>` | Build, so sánh entity với cơ sở dữ liệu hiện tại, sinh `src/database/migrations/<timestamp>-<Tên>.ts` và định dạng bằng Prettier. Không có thay đổi thì báo lỗi và không sinh tệp |
| `pnpm migration:run` | Build rồi chạy mọi migration đang chờ trong một giao dịch |
| `pnpm migration:revert` | Build rồi quay lui migration gần nhất |

TypeORM CLI chạy trên bản build (`dist/`) vì Node không nạp được decorator từ tệp TypeScript; cả ba lệnh tự build trước nên không dùng nhầm bản build cũ. CLI kết nối bằng `bookshelf_migrator`, cùng cấu hình với ứng dụng (`database-options.ts`).

**Quy trình khi thay đổi cấu trúc:**

1. Sửa tài liệu này nếu cấu trúc khác thiết kế (bảng, cột, ràng buộc, index).
2. Viết hoặc sửa entity theo tài liệu này; khai báo tên theo DB9, kiểu quan hệ theo DB11.
3. `pnpm migration:generate <Tên>`, ví dụ `CreateAccounts`, `AddLocationToCopies`.
4. **Đọc lại và chỉnh tay** migration (ADR-0002 quy ước 2): bổ sung phần decorator không khai báo được (extension, hàm SQL, index biểu thức như `lower(name)` hay index trigram, cấp quyền, dữ liệu khởi tạo); kiểm tra tên ràng buộc, kiểu cột, `down()` quay lui đúng.
5. `pnpm migration:run`, rồi `pnpm migration:revert` và `pnpm migration:run` lại để chắc `down()` chạy được.
6. Commit migration cùng entity và tài liệu trong cùng PR.

**Không sửa migration đã merge vào `develop`:** môi trường khác có thể đã chạy nó. Muốn đổi thì viết migration mới.

**Khi triển khai:** ứng dụng đã được build, nên chạy thẳng TypeORM CLI trên bản build, không dùng `pnpm migration:run` (lệnh này gọi `nest build`, cần công cụ phát triển trên máy chủ). Chạy trong `apps/api`, với `DATABASE_MIGRATOR_URL` của tài khoản `bookshelf_migrator`, như một bước riêng trước khi khởi động lại ứng dụng (ADR-0002 quy ước 2; script triển khai trong #18):

```bash
pnpm exec typeorm -d dist/database/data-source.js migration:run
```

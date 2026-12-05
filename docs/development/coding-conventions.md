# Quy ước đặt tên và viết mã — BookShelf

- **Issue:** #29
- **Áp dụng cho:** toàn bộ mã nguồn trong `apps/web`, `apps/api`, `packages/shared`
- **Liên quan:** [Kiến trúc tổng thể](../architecture/overview.md) (cấu trúc thư mục, module), [ADR-0002](../architecture/adr/0002-orm.md) (TypeORM), [CONTRIBUTING.md](../../CONTRIBUTING.md) (quy ước Git)

Tài liệu quy định cách đặt tên và viết mã chung cho cả nhóm. Quy ước Git (tên nhánh, commit, Pull Request) nằm trong CONTRIBUTING.md, không lặp lại ở đây. Các quy tắc được kiểm tra tự động bằng ESLint và Prettier trong CI (#16); quy tắc nào chưa kiểm tra tự động được thì người review kiểm tra.

## 1. Nguyên tắc chung

| # | Nguyên tắc |
|---|---|
| N1 | **Tên trong mã viết bằng tiếng Anh.** Tiếng Việt chỉ dùng cho nội dung hiển thị trên giao diện, thông báo lỗi gửi tới người dùng và tài liệu |
| N2 | **Tên nói rõ ý nghĩa nghiệp vụ**, dùng đúng thuật ngữ trong bảng thuật ngữ (mục 2); không viết tắt trừ các từ viết tắt phổ biến ở mục 2 |
| N3 | **Một khái niệm, một tên** xuyên suốt cơ sở dữ liệu, API và mã ở cả hai phía; chỉ khác cách viết theo quy tắc của từng nơi (ví dụ `loan_items` → `loanItems` → `LoanItem`). Đường dẫn trang mà người dùng nhìn thấy trên thanh địa chỉ được dùng từ thân thiện hơn (mục 6) |
| N4 | Chú thích trong mã viết bằng tiếng Anh, giải thích **vì sao**, không lặp lại mã làm gì |

## 2. Bảng thuật ngữ

Tên tiếng Anh thống nhất cho các khái niệm trong [Business Rules](../requirements/business-rules.md):

| Tiếng Việt | Tiếng Anh trong mã | Ghi chú |
|---|---|---|
| Tài khoản | `account` | |
| Vai trò | `role` | `ADMIN`, `LIBRARIAN`, `MEMBER` |
| Phiên đăng nhập | `session` | |
| Hồ sơ độc giả | `member` (bảng `members`) | Không dùng `reader`, `user` cho độc giả |
| Mã thành viên | `memberCode` | |
| Đầu sách | `title` | Không dùng `book` cho đầu sách |
| Bản sách | `copy` (bảng `copies`) | Một cuốn sách vật lý |
| Mã quản lý bản sách | `copyCode` | Mã trên nhãn, mã vạch |
| Tác giả, thể loại, nhà xuất bản | `author`, `category`, `publisher` | |
| Vị trí lưu trữ | `location` | |
| Phiếu mượn | `loan` | |
| Lượt mượn | `loanItem` | Một bản sách trong một phiếu mượn |
| Hạn trả | `dueAt` | Thời điểm 23:59:59 của ngày hạn trả (BR-05-07) |
| Trả sách | `return` | Trong tên hàm dùng `returnCopy` vì `return` là từ khóa |
| Quá hạn | `overdue` | |
| Ngừng lưu hành | `discontinued` | |
| Thanh lý | `withdrawn` | |
| Chính sách mượn trả | `loanPolicy` | Module `loan-policies`, bảng `loan_policies`, API `/api/loan-policies` |
| Lần thay đổi chính sách | `loanPolicyChange` | Bảng `loan_policy_changes` |
| Lần thay đổi trạng thái bản sách | `copyStatusChange` | Bảng `copy_status_changes` |
| Lần thay đổi trạng thái thành viên | `memberStatusChange` | Bảng `member_status_changes` |
| Tình trạng sách khi trả | `returnCondition` | `USABLE` (sử dụng được), `DAMAGED` (hư hỏng) |
| Token kích hoạt, khôi phục mật khẩu | `authToken` | Bảng `auth_tokens` |
| Email chờ gửi (outbox) | `outboxEmail` | Bảng `outbox_emails` |
| Nhật ký kiểm toán | `auditLog` | Bảng `audit_logs` |
| Khóa chống gửi trùng | `idempotencyKey` | Bảng `idempotency_keys`, header `Idempotency-Key` |

Từ viết tắt được phép: `id`, `api`, `url`, `isbn`, `smtp`, `db`. Từ viết tắt viết như một từ thường theo kiểu đặt tên: `isbn`, `Isbn`, `ISBN` (trong hằng số); `apiUrl`, không viết `APIURL`.

## 3. Tệp và thư mục

| Đối tượng | Quy tắc | Ví dụ |
|---|---|---|
| Thư mục | `kebab-case` | `loan-items/`, `features/loans/` |
| Tệp thường (TypeScript) | `kebab-case.ts` | `date-time.ts`, `loan.view.ts` |
| Tệp NestJS | `<tên>.<loại>.ts`, loại là một trong: `module`, `controller`, `service`, `entity`, `mapper`, `guard`, `pipe`, `filter`, `interceptor`, `middleware`, `decorator`, `strategy`, `logger`, `command` | `loans.module.ts`, `loans.controller.ts`, `loans.service.ts`, `loan-item.entity.ts`, `loans.mapper.ts`, `roles.guard.ts`, `request-context.middleware.ts`, `app.logger.ts` |
| Thư mục trong `packages/shared` | `src/<module>/`, tên trùng với module API; `src/common/` cho phần dùng chung giữa các module (phân trang, định dạng lỗi, ngày giờ) | `shared/src/loans/loan.schema.ts`, `shared/src/common/date-time.ts` |
| Tệp migration | Tên do TypeORM CLI sinh: `<timestamp>-<DescriptionInPascalCase>.ts`, phần mô tả bằng tiếng Anh | `1764400000000-CreateLoans.ts` |
| Tệp component React | `PascalCase.tsx`, trùng tên component được export | `CheckoutCart.tsx`, `FormField.tsx` |
| Tệp trang Next.js | Theo quy ước của Next.js | `page.tsx`, `layout.tsx`, `route.ts`, `error.tsx`, `not-found.tsx`, `proxy.ts` (Next.js 16, tên cũ `middleware.ts`) |
| Tệp hook | `useXxx.ts`, trùng tên hook | `useCheckout.ts` |
| Tệp gọi API của module (web, SDK và khóa truy vấn — ADR-0003) | `<module>.api.ts`, `<module>.queries.ts` | `loans.api.ts`, `loans.queries.ts` |
| Bộ gọi HTTP (web, `lib/api`) | Interface `HttpClient` và phần lõi dùng chung: `http-core.ts` (ADR-0003 gọi là `http-client.ts`; đổi tên để không nhầm với `http.client.ts`). Mỗi bộ gọi: `http.<nơi-chạy>.ts`. Phần chỉ chạy ở máy chủ có đuôi `.server.ts` | `http-core.ts`, `http.server.ts`, `http.client.ts`, `upstream.server.ts` |
| Tệp schema Zod (`shared`) | `<đối-tượng>.schema.ts` | `loan.schema.ts` |
| Tệp kiểu dữ liệu (`shared`) | `<đối-tượng>.types.ts` | `loan.types.ts` |
| Tệp hằng số (`shared`) | `<đối-tượng>.constants.ts` | `loan.constants.ts` |
| Tệp kiểm thử | API: `<tệp>.spec.ts` (mặc định của NestJS), kiểm thử tích hợp cần PostgreSQL: `<tệp>.integration.spec.ts`; web và `shared`: `<tệp>.test.ts` hoặc `.test.tsx`; đặt cạnh tệp được kiểm thử. Đầu-cuối: `e2e/tests/<luồng>.spec.ts`. Tên kiểm thử ghi mã tiêu chí nghiệm thu hoặc Business Rule ([Kế hoạch kiểm thử](../testing/test-plan.md) mục 5) | `loans.service.spec.ts`, `loans.integration.spec.ts`, `useCheckout.test.ts`, `sign-in.spec.ts` |
| Tệp câu chuyện thư viện mẫu | `<Component>.stories.tsx` (Storybook — ADR-0005) | `Button.stories.tsx` |
| Tệp style của component | `<Component>.module.css` cạnh component, chỉ dùng biến trong `styles/tokens.css` (ADR-0005) | `Button.module.css` |

## 4. Mã TypeScript

### 4.1. Tên

| Đối tượng | Quy tắc | Ví dụ |
|---|---|---|
| Biến, tham số, hàm, phương thức | `camelCase`; hàm bắt đầu bằng động từ | `loanItems`, `createLoan()`, `findByAccountId()` |
| Biến và thuộc tính boolean | Bắt đầu bằng `is`, `has`, `can`, `should` | `isOverdue`, `hasAccount`, `canConfirm` |
| Hằng số cấp module | `UPPER_SNAKE_CASE` | `MAX_PAGE_SIZE`, `DEFAULT_PAGE_SIZE` |
| Class | `PascalCase`; class NestJS có hậu tố theo loại | `LoansController`, `LoansService`, `RolesGuard`, `ZodValidationPipe` |
| Entity TypeORM | `PascalCase`, số ít, **không** có hậu tố | `Loan`, `LoanItem`, `Copy` |
| Kiểu dữ liệu (`type`) | `PascalCase`; không thêm tiền tố `I` hay `T` | `LoanResponse`, `CheckoutItemView` |
| Kiểu request, response của API | `<Hành-động><Đối-tượng>Input`, `<Đối-tượng>Response` | `CreateLoanInput`, `LoanResponse` |
| Kiểu dữ liệu hiển thị (`model/` của web) | `<Đối-tượng>View` | `LoanItemView`, `CheckoutItemView` |
| Schema Zod | Tên kiểu suy ra viết `camelCase` + `Schema`; kiểu suy ra mang đúng tên đó, bỏ `Schema` | `createLoanInputSchema` → `type CreateLoanInput = z.infer<typeof createLoanInputSchema>`; `loanResponseSchema` → `LoanResponse` |
| Component React | `PascalCase` | `CheckoutCart`, `LoanDetailScreen` |
| Màn hình (`screens/`) | `<Tên>Screen` | `CheckoutScreen` |
| Template dùng chung | `<Tên>Layout` cho bố cục khu vực, `<Tên>PageTemplate` cho kiểu trang | `StaffLayout`, `ListPageTemplate` |
| Hook | `useXxx` | `useCheckout` |
| Prop nhận sự kiện | `onXxx` | `onScan`, `onRemove`, `onConfirm` |
| Hàm xử lý sự kiện trong component | `handleXxx` | `handleScan` |
| Hàm chuyển entity sang response của API (`*.mapper.ts`) | `to<Tên>Response` | `toLoanResponse`, `toLoanItemResponse` |
| Hàm chuyển dữ liệu sang dữ liệu hiển thị (`model/`) | `to<Tên>View` | `toCartView`, `toLoanItemView` |

### 4.2. Giá trị trạng thái và hằng số liệt kê

- **Không dùng `enum` của TypeScript.** Dùng đối tượng `as const` kèm kiểu union, đặt trong `packages/shared`, để dùng được với `z.enum(...)` và không sinh mã thừa.
- **Giá trị trạng thái viết `UPPER_SNAKE_CASE` tiếng Anh**, giống hệt nhau ở cơ sở dữ liệu, API và mã. Nhãn tiếng Việt chỉ có ở giao diện, do `model/` của module ánh xạ.

```typescript
// packages/shared/src/loans/loan.constants.ts
export const LOAN_ITEM_STATUS = {
  ON_LOAN: "ON_LOAN",
  RETURNED: "RETURNED",
  LOST: "LOST",
  CANCELLED: "CANCELLED",
  TRANSFERRED: "TRANSFERRED",
} as const;
export type LoanItemStatus = (typeof LOAN_ITEM_STATUS)[keyof typeof LOAN_ITEM_STATUS];
```

| Trạng thái (Business Rules mục 2) | Giá trị |
|---|---|
| Bản sách: Sẵn có, Đang mượn, Hư hỏng, Mất, Đã thanh lý | `AVAILABLE`, `ON_LOAN`, `DAMAGED`, `LOST`, `WITHDRAWN` |
| Đầu sách: Đang lưu hành, Ngừng lưu hành | `ACTIVE`, `DISCONTINUED` |
| Hồ sơ độc giả: Hoạt động, Đình chỉ, Hết hiệu lực | `ACTIVE`, `SUSPENDED`, `EXPIRED` |
| Tài khoản: Chưa kích hoạt, Hoạt động, Bị khóa | `PENDING_ACTIVATION`, `ACTIVE`, `LOCKED` |
| Phiếu mượn: Đang mượn, Hoàn tất, Đã hủy | `OPEN`, `COMPLETED`, `CANCELLED` |
| Lượt mượn: Đang mượn, Đã trả, Đã ghi nhận mất, Đã hủy, Đã chuyển | `ON_LOAN`, `RETURNED`, `LOST`, `CANCELLED`, `TRANSFERRED` |
| Vai trò: Quản trị viên, Thủ thư, Độc giả | `ADMIN`, `LIBRARIAN`, `MEMBER` |

Phiếu mượn dùng `OPEN` chứ không dùng `ON_LOAN` dù nhãn tiếng Việt cũng là "Đang mượn": phiếu còn mở khi còn ít nhất một lượt mượn chưa xử lý, kể cả khi đã trả một phần. `ON_LOAN` chỉ dành cho bản sách và lượt mượn, nơi nó có nghĩa là cuốn sách đang ở tay độc giả.

### 4.3. Kiểu dữ liệu

- Bật `strict` của TypeScript. Không dùng `any`; khi chưa biết kiểu thì dùng `unknown` rồi thu hẹp.
- Dùng `type` cho hình dạng dữ liệu; chỉ dùng `interface` khi cần để class hiện thực.
- Không dùng dấu `!` để ép bỏ kiểm tra rỗng; kiểm tra tường minh.

### 4.4. Import và export

- **Dùng export có tên** (`export function`, `export const`). Chỉ dùng `export default` ở nơi framework bắt buộc: `page.tsx`, `layout.tsx`, `error.tsx`, `not-found.tsx`, tệp cấu hình, tệp story `*.stories.tsx` và cấu hình trong `.storybook/` (ADR-0005).
- **Đường dẫn import:**
  - Trong một ứng dụng, import theo alias `@/` trỏ tới `src/` (ví dụ `@/features/loans`, `@/components/atoms/Button`); chỉ dùng đường dẫn tương đối cho tệp cùng thư mục hoặc thư mục con trực tiếp.
  - Next.js hỗ trợ sẵn alias qua `paths` trong `tsconfig.json`. Với `apps/api`, Nest CLI đổi alias thành đường dẫn tương đối khi build, Vitest đọc `paths` khi chạy kiểm thử (cấu hình trong #16).
  - `packages/shared` không có alias (build bằng `tsc`, không đổi alias): import giữa các thư mục trong gói dùng đường dẫn tương đối, kể cả thư mục cha, ví dụ `../common/check-result.schema.js`.
  - `apps/api` và `packages/shared` chạy ESM theo `nodenext`, nên đường dẫn import trỏ tới tệp của chính gói ghi đuôi `.js` (`@/database/sql-check.js`, `./problem.schema.js`). `apps/web` không ghi đuôi.
  - Gói dùng chung import theo tên gói `@bookshelf/shared`.
  - Module giao diện chỉ được import từ `index.ts` của module khác qua `@/features/<module>`, không import sâu vào bên trong (overview mục 6.3).
- **Thứ tự import**, mỗi nhóm cách nhau một dòng trống: (1) thư viện có sẵn của Node.js, (2) thư viện bên ngoài, (3) `@bookshelf/shared`, (4) alias `@/`, (5) đường dẫn tương đối.

### 4.5. Chú thích và việc còn dở

- Chú thích giải thích lý do, ràng buộc nghiệp vụ hoặc điều không hiển nhiên; dẫn mã yêu cầu khi có (ví dụ `// BR-05-05: lock the member row so concurrent loans cannot exceed the limit`).
- Việc còn dở ghi dạng `// TODO(#<số-issue>): <việc cần làm>`; không để `TODO` không có số issue.
- Không để mã bị chú thích hóa (commented-out code) trong commit.

### 4.6. Định dạng

Định dạng do Prettier đảm nhận, không tranh luận khi review: thụt lề 2 dấu cách, dấu chấm phẩy cuối câu, dấu nháy kép, độ dài dòng tối đa 100 ký tự, dấu phẩy cuối ở danh sách nhiều dòng. Cấu hình cụ thể nằm trong #16.

## 5. API

| Đối tượng | Quy tắc | Ví dụ |
|---|---|---|
| Đường dẫn tài nguyên | `/api/<tài-nguyên-số-nhiều>`, nhiều từ thì `kebab-case` | `/api/loans`, `/api/loan-items`, `/api/members/{id}` |
| Hành động không phải tạo, đọc, sửa, xóa | Động từ sau tài nguyên | `POST /api/loans/{id}/cancel`, `POST /api/loans/{id}/transfer` |
| Người dùng đang đăng nhập và tài nguyên của họ | `GET /api/me` trả về tài khoản hiện tại và vai trò (chỉ đọc, US-01-09); tài nguyên của người đó nằm dưới `/api/me/<tài-nguyên>`, tên tài nguyên theo bảng thuật ngữ | `GET /api/me`, `GET /api/me/loans`, `GET /api/me/member`, `PATCH /api/me/member` (hồ sơ độc giả); module xử lý theo overview mục 5.3 |
| Xác thực | Hành động dưới `/api/auth` | `POST /api/auth/login`, `POST /api/auth/logout`, `POST /api/auth/activate` |
| Tham số query | `camelCase` | `?pageSize=20&includeDiscontinued=true` |
| Trường JSON | `camelCase` | `{ "memberCode": "M0001", "dueAt": "2026-12-13T16:59:59Z" }` |
| Thời điểm trong JSON | Chuỗi ISO 8601 theo UTC; tên trường kết thúc bằng `At` | `createdAt`, `dueAt`, `returnedAt` |
| Ngày không có giờ trong JSON | Chuỗi `YYYY-MM-DD`; tên trường kết thúc bằng `Date` | `fromDate`, `toDate` |
| Header tự định nghĩa | `Kebab-Case` theo chuẩn HTTP | `Idempotency-Key` |
| Mã lỗi nghiệp vụ | `UPPER_SNAKE_CASE`, mô tả lỗi. Mã chung và mã HTTP tương ứng: [Quy ước API](../architecture/api-conventions.md) mục 6 | `COPY_NOT_ELIGIBLE`, `MEMBER_HAS_OVERDUE_ITEMS` |

## 6. Giao diện

| Đối tượng | Quy tắc | Ví dụ |
|---|---|---|
| Đường dẫn trang | `kebab-case` tiếng Anh; khu vực nhân viên có tiền tố `/staff`. Được dùng từ thân thiện với người dùng thay cho thuật ngữ trong mã (ngoại lệ của nguyên tắc N3) | `/staff/circulation/checkout`, `/me/loans`, `/me/profile` (hồ sơ độc giả, gọi `/api/me/member`) |
| Tham số đường dẫn | `[camelCase]` | `app/staff/loans/[id]/page.tsx` |
| Tên lớp CSS (nếu cần viết tay) | `kebab-case` | `scan-input` |
| Thuộc tính `data-testid` | `kebab-case`, `<thành-phần>-<vai-trò>` | `checkout-confirm-button` |

## 7. Cơ sở dữ liệu

Entity và thuộc tính trong mã đặt theo mục 4 (`LoanItem.copyId`); **naming strategy của TypeORM tự đổi sang tên trong cơ sở dữ liệu** theo bảng dưới (cài trong #14). Index và ràng buộc **được đặt tên tường minh** trong decorator hoặc migration, vì TypeORM mặc định sinh tên dạng mã băm khó đọc.

| Đối tượng | Quy tắc | Ví dụ |
|---|---|---|
| Bảng | `snake_case`, **danh từ đếm được ở số nhiều**, theo bảng thuật ngữ (mục 2) | `loans`, `loan_items`, `copies`, `members`, `audit_logs` |
| Bảng ghi lịch sử thay đổi | `<đối-tượng>_changes` thay vì dùng `history` (không đếm được) | `copy_status_changes`, `loan_policy_changes` |
| Bảng hàng đợi | `<hàng-đợi>_<danh-từ-số-nhiều>` thay vì dùng `outbox`, `queue` đứng một mình | `outbox_emails` |
| Bảng nối nhiều–nhiều | `<bảng-1>_<bảng-2>` theo thứ tự chữ cái | `authors_titles`, `categories_titles` |
| Cột | `snake_case` | `member_code`, `copy_code` |
| Khóa chính | `id` | |
| Khóa ngoại | `<bảng-số-ít>_id` | `loan_id`, `copy_id`, `account_id` |
| Khóa ngoại theo vai trò | `<vai-trò>_<bảng-số-ít>_id` khi cột trỏ tới bảng khác với một vai trò cụ thể, nhất là khi một bảng có nhiều khóa ngoại tới cùng một bảng. Trong entity, đặt tên quan hệ theo vai trò (`changedByAccount`); naming strategy tự sinh tên cột | `changed_by_account_id`, `cancelled_by_account_id`, `transferred_from_loan_id` |
| Cột thời điểm | `<việc>_at`, kiểu `timestamptz` | `created_at`, `updated_at`, `due_at`, `returned_at` |
| Cột boolean | `is_`, `has_` | `is_overdue_on_return` |
| Cột trạng thái | `status`, giá trị theo mục 4.2 | `status = 'ON_LOAN'` |
| Cột phiên bản (khóa lạc quan) | `version` | |
| Khóa chính (ràng buộc) | `pk_<bảng>` | `pk_loans` |
| Khóa ngoại (ràng buộc) | `fk_<bảng>_<cột>` | `fk_loan_items_copy_id` |
| Ràng buộc duy nhất | `uq_<bảng>_<cột-hoặc-ý-nghĩa>` | `uq_copies_copy_code`, `uq_loan_items_active_copy` |
| Index | `idx_<bảng>_<cột-hoặc-ý-nghĩa>` | `idx_titles_search` |
| Ràng buộc `CHECK` | `ck_<bảng>_<ý-nghĩa>` | `ck_copies_status` |
| Hàm SQL tự viết | `snake_case`, động từ | `normalize_search_text` |
| Tên cần tránh | Không đặt tên bảng, cột trùng từ khóa SQL (`order`, `user`, `group`, `limit`…) | Dùng `display_order` thay cho `order` |

### 7.1. Ánh xạ tên giữa các tầng

Tên của cùng một khái niệm có thể khác nhau giữa các tầng. Mọi chỗ khác nhau phải được ánh xạ ở **đúng một nơi** theo bảng dưới; tên khác nhau vẫn phải là **cùng một khái niệm** trong bảng thuật ngữ (nguyên tắc N3), chỉ đổi cách gọi, không đổi ý nghĩa.

| Chỗ ánh xạ | Trường hợp | Cách làm | Nơi đặt |
|---|---|---|---|
| Cột ↔ thuộc tính entity | Chỉ khác cách viết (`copy_id` ↔ `copyId`) | Naming strategy tự đổi; **không khai báo gì** | Cấu hình TypeORM (#14) |
| | Khác tên thật sự: cột phải giữ tên vì dữ liệu chuyển từ hệ thống cũ (OI-04), tên cột quá dài | Khai báo tường minh `@Column({ name: "..." })`, `@JoinColumn({ name: "..." })`, `@Entity("...")`, **kèm chú thích lý do**. Chỉ dùng khi thật cần; người review kiểm tra | Entity |
| Entity ↔ JSON trả về từ API | Response khác entity: ẩn cột nội bộ (`version`, mã băm mật khẩu, mã băm token…), thêm trường tính sẵn (`daysOverdue`), gộp dữ liệu từ nhiều bảng, đổi định dạng thời điểm sang chuỗi ISO 8601 | **Không trả entity trực tiếp.** Service trả entity; Controller gọi hàm `to<Tên>Response(...)` để chuyển sang kiểu `<Tên>Response` định nghĩa trong `packages/shared` (overview mục 5.1) | `<module>.mapper.ts` trong module API |
| JSON request ↔ entity | Dữ liệu người dùng gửi lên | Kiểm tra bằng schema Zod (pipe toàn cục), rồi Service gán từng trường cần thiết vào entity; không gán nguyên đối tượng request vào entity | Service |
| JSON API ↔ dữ liệu hiển thị | Nhãn tiếng Việt, định dạng ngày giờ, sắp xếp để hiển thị | Hàm `to<Tên>View(...)` | `model/` của module giao diện (overview mục 6.3) |

```typescript
// apps/api/src/loans/loans.mapper.ts
export function toLoanResponse(loan: Loan): LoanResponse {
  return {
    id: loan.id,
    memberId: loan.memberId,
    status: loan.status,
    borrowedAt: loan.borrowedAt.toISOString(),
    dueAt: loan.dueAt.toISOString(),
    loanItems: loan.loanItems.map(toLoanItemResponse),
    // version, internal audit fields: intentionally not exposed
  };
}

// Explicit column name — only when the name truly differs
@Column({ name: "legacy_catalog_no", type: "varchar", length: 50, nullable: true })
legacyCatalogNumber: string | null; // Kept from the imported catalogue (OI-04)
```

Lý do không trả entity trực tiếp: tránh lộ dữ liệu nhạy cảm (ví dụ mã băm mật khẩu trong entity tài khoản), giữ API ổn định khi cấu trúc bảng thay đổi, và để kiểu dữ liệu của API do `packages/shared` quyết định (overview nguyên tắc P6).

## 8. Biến môi trường và cấu hình

| Quy tắc | Ví dụ |
|---|---|
| `UPPER_SNAKE_CASE`, nhóm theo tiền tố của thành phần | `DATABASE_URL`, `SMTP_HOST`, `SMTP_PORT`, `SESSION_IDLE_MINUTES_STAFF` |
| Biến chỉ phía máy chủ Next.js không có tiền tố đặc biệt | `API_INTERNAL_URL` |
| Chỉ biến **không bí mật** mới được dùng tiền tố `NEXT_PUBLIC_` (sẽ bị đưa xuống trình duyệt) | `NEXT_PUBLIC_APP_NAME` |
| Mọi biến được liệt kê, có mô tả, trong `.env.example` của ứng dụng; không đặt giá trị bí mật thật | |

## 9. Hiện thực và kiểm tra

| Phần | Issue hiện thực | Cách kiểm tra |
|---|---|---|
| Naming strategy của TypeORM, tên bảng, cột, index | #14 | Đọc lại migration trong PR |
| Ánh xạ entity sang response (`*.mapper.ts`), khai báo tên cột tường minh | Mọi PR có entity hoặc API | Người review: không có entity nào được trả trực tiếp; mỗi tên cột khai báo tay có chú thích lý do |
| Đường dẫn API, trường JSON, mã lỗi | #15 | Kiểm thử tích hợp API, review |
| Luật ESLint: `@typescript-eslint/naming-convention`, đặt tên tệp, thứ tự import, cấm `enum`, cấm `any`, cấm import sâu vào module khác; cấu hình Prettier | #16 | CI chạy trên mọi PR |
| Đặt tên component, cấu trúc thư mục giao diện; luật ESLint: component chỉ import cùng cấp hoặc cấp thấp hơn, `components/` không import `features/`, chỉ `components/` import `react-aria-components` (overview mục 6.4, ADR-0005) | #19 | CI chạy trên mọi PR; review, thư viện mẫu |
| Khả năng tiếp cận của component: mọi story qua axe (`src/stories-a11y.test.ts`), tương phản màu (`styles/tokens.test.ts`) | #19 | CI chạy trên mọi PR |
| Mã Business Rule trong tên kiểm thử (`BR-xx-yy:`) | #20 | `pnpm test:rules`; CI kiểm tra BR-03, BR-05, BR-06 từ cuối Sprint 5 ([Kế hoạch kiểm thử](../testing/test-plan.md) mục 5.2) |
| Các quy tắc chưa kiểm tra tự động (bảng thuật ngữ, ý nghĩa của tên, chú thích) | Mọi PR | Người review |

Khi cần thay đổi quy ước, sửa tài liệu này trong một PR riêng trước, rồi mới áp dụng vào mã.

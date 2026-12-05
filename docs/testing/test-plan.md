# Kế hoạch kiểm thử

- **Issue:** #20 (Sprint 0)
- **Liên quan:** [Định nghĩa Hoàn thành](../project-status.md) mục 3.2, [user-stories.md](../requirements/user-stories.md), [non-functional-requirements.md](../requirements/non-functional-requirements.md) (NFR-06), [overview.md](../architecture/overview.md) mục 6.3, [ADR-0002](../architecture/adr/0002-orm.md), [ADR-0005](../architecture/adr/0005-ui-tooling.md)

## 1. Mục tiêu và phạm vi

Tài liệu này thống nhất cách kiểm thử để mọi story đạt Định nghĩa Hoàn thành theo cùng một cách:

- Mỗi tiêu chí nghiệm thu của story có ít nhất một kiểm thử tự động (mục 5.1).
- Mỗi Business Rule có kiểm thử tự động; bắt buộc với BR-03, BR-05, BR-06 (NFR-06-01, mục 5.2).
- Độ bao phủ phần xử lý nghiệp vụ tối thiểu 70% số dòng (NFR-06-02, mục 6).
- Kiểm thử và kiểm tra quy ước chạy tự động trên mọi PR trước khi merge (NFR-06-03, mục 7).

Phạm vi: `apps/api`, `apps/web`, `packages/shared` và kiểm thử đầu-cuối trong `e2e/`. Kiểm thử tải, quét bảo mật và kiểm tra khả năng tiếp cận thủ công làm ở Sprint 7 (mục 8).

## 2. Công cụ

| Việc | Công cụ | Phiên bản (05/12/2026) | Ghi chú |
|---|---|---|---|
| Chạy kiểm thử đơn vị và tích hợp | Vitest | 5.x | Cùng một công cụ cho API (NestJS), web và `shared`; chạy được TypeScript và ESM không cần cấu hình thêm. Đã dùng từ #16, nên không chuyển sang Jest |
| Gọi API qua HTTP trong kiểm thử | `@nestjs/testing`, `supertest` | 12.x, 7.x | Dựng ứng dụng như `main.ts` (`configureApp`) rồi gọi qua HTTP |
| Kiểm thử component | `@testing-library/react`, `@testing-library/user-event`, `happy-dom` | 16.x, 14.x, 21.x | Thao tác như người dùng, kể cả bàn phím ([ADR-0005](../architecture/adr/0005-ui-tooling.md) mục 5) |
| Khả năng tiếp cận của component | `axe-core` trên mọi story | 4.x | `apps/web/src/stories-a11y.test.ts`; tương phản màu do `styles/tokens.test.ts` kiểm tra |
| Kiểm thử đầu-cuối | Playwright (`@playwright/test`), Chromium | 1.x | Chạy trên bản build như máy chủ thật |
| Độ bao phủ | `@vitest/coverage-v8` | 5.x | Chỉ đo phần xử lý nghiệp vụ của API (mục 6) |
| Truy vết Business Rule | `scripts/report-rule-tests.mjs` | — | Báo cáo BR chưa có kiểm thử (mục 5.2) |

## 3. Các mức kiểm thử

| Mức | Kiểm tra gì | Nơi đặt, tên tệp | Cần gì để chạy |
|---|---|---|---|
| Đơn vị | Business Rule trong service và hàm thuần của API; schema trong `shared`; `model/`, `hooks/`, `components/`, `api/` của module giao diện | API: `<tệp>.spec.ts`; web và `shared`: `<tệp>.test.ts(x)`; cạnh tệp được kiểm thử | Không cần gì |
| Tích hợp | API với PostgreSQL thật: giao dịch, khóa dòng, ràng buộc, quyền của tài khoản ứng dụng, cả ứng dụng qua HTTP | `apps/api/src/**/<tệp>.integration.spec.ts` | PostgreSQL đã migrate |
| Đầu-cuối | Luồng chính của story qua trình duyệt thật: web, tầng chuyển tiếp, API, PostgreSQL | `e2e/tests/<luồng>.spec.ts` | Bản build, PostgreSQL đã migrate, Chromium |

Ngoài ba mức trên, CI còn kiểm tra tĩnh: lint, typecheck, build Storybook, axe trên mọi story, tương phản màu.

### 3.1. Đơn vị

- Kiểm thử Business Rule ở mức thấp nhất kiểm tra được nó. Service của API thay repository bằng mock qua `getRepositoryToken(Entity)` ([ADR-0002](../architecture/adr/0002-orm.md)). Quy tắc tách được thành hàm thuần (ví dụ `checkLoanEligibility`) thì kiểm thử hàm đó.
- Module giao diện kiểm thử theo từng phần như [overview](../architecture/overview.md) mục 6.3: `model/` là hàm thuần; `api/` và `hooks/` dùng `HttpClient` giả; `components/` render với dữ liệu giả và thao tác bằng bàn phím; `screens/` ghép hook với component, chỉ giả phần gọi API.
- Không gọi mạng, không dùng cơ sở dữ liệu, không phụ thuộc giờ máy: thời gian cố định bằng `vi.useFakeTimers()` và `vi.setSystemTime()`, múi giờ thư viện là `Asia/Ho_Chi_Minh` (GEN-08).

### 3.2. Tích hợp

- Dùng cho phần mà mock không chứng minh được: giao dịch và khóa dòng khi mượn trả ([ADR-0002](../architecture/adr/0002-orm.md)), ràng buộc và trigger của cơ sở dữ liệu, tìm kiếm không dấu, quyền của `bookshelf_app`, cả ứng dụng NestJS qua HTTP.
- Bọc bằng `describeWithDatabase` (`apps/api/src/testing/integration.ts`). Ở máy cá nhân, thiếu cơ sở dữ liệu thì bỏ qua; trong CI thì báo lỗi, nên mức này không thể lặng lẽ biến mất khỏi CI.
- Kết nối bằng tài khoản ứng dụng (`DATABASE_URL`), như ứng dụng thật.
- Máy cá nhân: cơ sở dữ liệu Docker ([local-setup.md](../development/local-setup.md)) và `apps/api/.env`. CI: service PostgreSQL 18, migrate trước khi chạy kiểm thử.
- Ví dụ: `app.integration.spec.ts` (cả ứng dụng, `/api/health` thấy PostgreSQL), `database/database-schema.integration.spec.ts` (tìm kiếm không dấu, quyền của tài khoản ứng dụng).

### 3.3. Đầu-cuối

- Mỗi story Must có giao diện thì luồng chính có ít nhất một kiểm thử đầu-cuối khi màn hình của story hoàn thành. Trường hợp lỗi và biến thể để ở mức đơn vị và tích hợp, vì chạy nhanh hơn và chỉ rõ chỗ sai.
- Chạy trên bản build như máy chủ thật: API từ `apps/api/dist`, web từ bản `standalone` của Next.js (`e2e/start-web.mjs`, giống `infra/docker/app.Dockerfile`).
- Ngôn ngữ trình duyệt `vi-VN`, múi giờ `Asia/Ho_Chi_Minh`. Khu vực nhân viên chạy ở màn hình 1280 px (NFR-07-04); project cho điện thoại 360 px thêm khi có luồng đầu tiên của độc giả.
- Tìm phần tử theo vai trò và nhãn (`getByRole`, `getByLabel`) như người dùng và trình đọc màn hình thấy; thao tác bằng bàn phím ở các luồng của quầy mượn trả (NFR-08-02).
- Không thử lại khi lỗi (`retries: 0`): kiểm thử chỉ đạt ở lần chạy thứ hai là lỗi cần sửa.

## 4. Dữ liệu kiểm thử

| Mức | Cách chuẩn bị |
|---|---|
| Đơn vị | Dữ liệu viết ngay trong kiểm thử, hoặc hàm tạo dữ liệu nhỏ đặt cạnh kiểm thử; không dùng chung dữ liệu giữa các module |
| Tích hợp | Cơ sở dữ liệu đã migrate, không có dữ liệu mẫu. Mỗi kiểm thử tự tạo dữ liệu cần dùng: trong một giao dịch rồi rollback; nếu mã được kiểm thử tự commit thì dùng giá trị không trùng (ví dụ email chứa `randomUUID()`) và không phụ thuộc thứ tự chạy. Hàm tạo dữ liệu dùng chung đặt trong `apps/api/src/testing/` (không vào bản build) |
| Đầu-cuối | Từ Sprint 1: `globalSetup` của Playwright tạo bộ dữ liệu cố định (quản trị viên đầu tiên, thủ thư, độc giả, đầu sách, bản sách) bằng tài khoản migrator, sau khi xóa sạch bảng nghiệp vụ. Mỗi kiểm thử chỉ đọc dữ liệu đó, hoặc tạo bản ghi riêng có mã không trùng |

- Email không gửi thật: kiểm thử tích hợp đọc bảng `outbox_emails`; ở máy cá nhân, Mailpit nhận thư ([local-setup.md](../development/local-setup.md)).
- Không dùng dữ liệu thật của độc giả trong kiểm thử, kể cả bản sao (NFR-05-11).

## 5. Truy vết

### 5.1. Tiêu chí nghiệm thu

- Mỗi tiêu chí nghiệm thu (`AC1`, `AC2`… của story trong [user-stories.md](../requirements/user-stories.md)) có ít nhất một kiểm thử tự động, ở mức thấp nhất kiểm tra được nó.
- Tên kiểm thử bắt đầu bằng mã story và mã tiêu chí: `it("US-04-01 AC3: refuses an email already in use", …)`. Một kiểm thử có thể ghi nhiều mã.
- Mô tả PR của story liệt kê từng tiêu chí và tên kiểm thử tương ứng; người review đối chiếu khi review.

### 5.2. Business Rule

- Kiểm thử của một Business Rule ghi mã quy tắc ở đầu tên: `it("BR-05-05: rejects a cart larger than the remaining capacity", …)`.
- `pnpm test:rules` liệt kê theo nhóm số quy tắc đã có kiểm thử và các quy tắc còn thiếu. Kiểm thử đơn vị, tích hợp và đầu-cuối đều được tính.
- NFR-06-01 bắt buộc BR-03, BR-05, BR-06; Định nghĩa Hoàn thành áp dụng cho mọi quy tắc của story.
- `pnpm test:rules -- --check` báo lỗi khi một quy tắc của BR-03, BR-05, BR-06 chưa có kiểm thử. Lệnh này được đưa vào CI khi Sprint 5 kết thúc, lúc các nhóm quy tắc đó đã được hiện thực (kho sách Sprint 2, mượn trả Sprint 4, ngoại lệ Sprint 5). Trước đó, mỗi PR của story vẫn phải có kiểm thử cho quy tắc của story.

## 6. Độ bao phủ

- **Phạm vi đo (NFR-06-02):** phần xử lý nghiệp vụ là các module nghiệp vụ và module chỉ đọc của API ([overview](../architecture/overview.md) mục 5): `auth`, `catalog`, `inventory`, `members`, `loans`, `loan-policies`, `search`, `reports`. Không tính `*.module.ts` và `entities/`. Giao diện và `shared` không đo, vì quy tắc nghiệp vụ nằm ở API (nguyên tắc P1).
- **Ngưỡng:** 70% số dòng, khai báo trong `apps/api/vitest.config.ts`. Bước "Coverage" của CI báo lỗi nếu dưới ngưỡng.
- Chạy `pnpm test:coverage`; báo cáo HTML ở `apps/api/coverage/`.

## 7. Chạy kiểm thử

| Việc | Lệnh | Ghi chú |
|---|---|---|
| Đơn vị và tích hợp, mọi gói | `pnpm test` | Kiểm thử tích hợp chạy khi có cơ sở dữ liệu ([local-setup.md](../development/local-setup.md)) |
| Độ bao phủ phần nghiệp vụ | `pnpm test:coverage` | |
| Đầu-cuối | `pnpm build`, rồi `pnpm test:e2e` | Cần cơ sở dữ liệu đã migrate; cài trình duyệt một lần: `pnpm --filter @bookshelf/e2e exec playwright install chromium` |
| Business Rule chưa có kiểm thử | `pnpm test:rules` | |
| Xem component và lỗi khả năng tiếp cận | `pnpm --filter @bookshelf/web storybook` | |

**CI** ([`.github/workflows/ci.yml`](../../.github/workflows/ci.yml)) chạy trên mọi PR (NFR-06-03), theo thứ tự:

1. Format, lint, typecheck.
2. Build, build Storybook.
3. Tạo cơ sở dữ liệu và migrate (chạy, hoàn tác, chạy lại).
4. Kiểm thử đơn vị và tích hợp.
5. Độ bao phủ.
6. Đầu-cuối.
7. Smoke test của API đã build.

## 8. Kế hoạch cho Sprint 7

| Việc | Cách làm | Yêu cầu |
|---|---|---|
| Kiểm thử tải | Kịch bản k6 cho xem chi tiết, danh sách, tìm kiếm, xác nhận mượn trả, báo cáo; 200 người dùng đồng thời; dữ liệu theo quy mô ở mục 2 của NFR, tạo bằng script sinh dữ liệu; chạy trên môi trường giống VPS; báo cáo p95 | NFR-01-01 → NFR-01-05, NFR-02-01 |
| Quét bảo mật | OWASP ZAP (baseline, rồi full scan có đăng nhập) trên môi trường kiểm thử; `pnpm audit --prod`; rà header, cờ cookie, giới hạn đăng nhập sai; kiểm thử phân quyền theo từng vai trò với API | NFR-05-10, NFR-05 |
| Khả năng tiếp cận | `@axe-core/playwright` trên các màn hình chính trong kiểm thử đầu-cuối; thao tác chỉ bằng bàn phím ở quầy mượn trả; NVDA với Chrome trên các luồng của độc giả; phóng to 200%; điện thoại 360 px | NFR-08-01 → NFR-08-04 |
| Nghiệm thu MVP | Chạy lại toàn bộ tiêu chí nghiệm thu của story Must trên môi trường kiểm thử, ghi kết quả vào issue của Sprint 7 | Mốc M3 |

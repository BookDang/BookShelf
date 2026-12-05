# ADR-0004: Next.js là cổng duy nhất, chuyển tiếp mỏng `/api` tới NestJS

- **Trạng thái:** Đã chấp nhận
- **Ngày:** 29/11/2026
- **Issue:** #45 (sub-issue của #44)

## Bối cảnh

- Kiến trúc ban đầu cho nginx chuyển `/api` thẳng tới NestJS và `/` tới Next.js ([ADR-0001](0001-tech-stack.md) dòng reverse proxy; [overview](../overview.md) mục 3, 8); phương án BFF trong Next.js bị loại vì sợ thêm một nơi chứa nghiệp vụ (mục 1.3).
- Yêu cầu mới (29/11/2026): **trình duyệt không được gọi thẳng tới NestJS.** Mọi request từ trình duyệt phải đi qua Next.js.
- Ràng buộc giữ nguyên: nghiệp vụ và kiểm tra quyền chỉ nằm ở NestJS (nguyên tắc P1, P5, NFR-05-07); lỗi theo [quy ước API](../api-conventions.md); hai bộ gọi HTTP `serverHttp`, `browserHttp` theo [ADR-0003](0003-tanstack-query.md).

## Quyết định

### 1. Đường đi của request

```
Trình duyệt ──► nginx ──► Next.js ──┬── trang: render, Server Component ── serverHttp ─────────┐
                                    └── /api/*: Route Handler chuyển tiếp nguyên request ──────┤
                                        (cả hai dùng chung lib/api/upstream.server.ts)          ▼
                                                                         NestJS (chỉ nghe 127.0.0.1:4000)
```

- Quyết định này thay dòng reverse proxy của [ADR-0001](0001-tech-stack.md) (`/api` → NestJS); các phần khác của ADR-0001 giữ nguyên.
- nginx chuyển request tới Next.js; **không có** định tuyến nào từ nginx tới NestJS. Ngoại lệ duy nhất: nginx phục vụ trực tiếp tệp ảnh bìa tĩnh trên đĩa ([overview](../overview.md) mục 7.2), không liên quan tới API.
- NestJS chỉ nghe `127.0.0.1`, chỉ nhận request từ Next.js trên cùng máy.
- `browserHttp` vẫn gọi `/api/...` tương đối (cùng nguồn), nay do Next.js nhận.
- Server Component gọi NestJS trực tiếp bằng `serverHttp`, không đi vòng qua tầng chuyển tiếp.

### 2. Tầng chuyển tiếp mỏng

Một Route Handler duy nhất `apps/web/src/app/api/[...path]/route.ts` nhận mọi request `/api/*` và chuyển tiếp nguyên vẹn tới NestJS.

- Tầng chuyển tiếp **không dùng `serverHttp`**: `serverHttp` là `HttpClient` (ADR-0003), kiểm tra schema, đổi lỗi thành `ApiError` và gọi `redirect()` khi gặp 401; tầng chuyển tiếp phải trả nguyên mã HTTP và nội dung cho `browserHttp` tự chuẩn hóa.
- Phần dùng chung giữa `serverHttp` và tầng chuyển tiếp nằm ở `lib/api/upstream.server.ts` (`server-only`): địa chỉ `API_INTERNAL_URL`, kiểm tra đường dẫn, lọc cookie phiên, gắn `X-Request-Id`, thời gian chờ.
- `proxy.ts` của Next.js 16 (tên mới của `middleware.ts`) chỉ kiểm tra có cookie phiên để chuyển người chưa đăng nhập về `/login` ([overview](../overview.md) mục 6.6); **không** dùng để chuyển tiếp `/api`.

| Quy tắc | Nội dung |
|---|---|
| **Không chứa nghiệp vụ** | Không đọc, không sửa, không gộp nội dung request và phản hồi; không kiểm tra quyền (NestJS làm). Giữ nguyên tắc P1 |
| Phương thức | Chỉ `GET`, `POST`, `PATCH`, `DELETE` ([quy ước API](../api-conventions.md) mục 2); khác thì 405 |
| Đường dẫn | Chỉ chuyển tiếp tới `API_INTERNAL_URL` cố định, giữ nguyên `/api/...` và query; từ chối đường dẫn có `..`, `//` hoặc ký tự mã hóa thoát ra ngoài `/api/` (404) |
| Header gửi đi | Chỉ danh sách cho phép: `Content-Type`, `Accept`, `Idempotency-Key`, `Origin`, cookie phiên đăng nhập (không chuyển tiếp các cookie khác), `X-Request-Id` (chỉ nhận giá trị từ trình duyệt khi đúng định dạng UUID, nếu không thì tạo mới), `X-Forwarded-For`, `X-Forwarded-Proto` |
| Header trả về | Chỉ danh sách cho phép: `Content-Type`, `Set-Cookie` (đăng nhập, đăng xuất), `Retry-After`, `X-Request-Id`, `Idempotency-Replayed`, `Location`, `Cache-Control` |
| Nội dung | Chuyển tiếp nguyên mã HTTP và nội dung của NestJS, kể cả lỗi problem+json. Giới hạn kích thước request giống NestJS |
| Thời gian chờ | Có; quá thời gian thì trả 504 |
| Lỗi của chính tầng chuyển tiếp | Trả problem+json theo quy ước API: không kết nối được NestJS thì 502 `UPSTREAM_UNAVAILABLE`; quá thời gian chờ thì 504 `UPSTREAM_TIMEOUT`; phương thức hoặc đường dẫn không hợp lệ thì 405 hoặc 404 |
| Bộ nhớ đệm | Không cache (`no-store`), dữ liệu theo người dùng |
| Nhật ký | Ghi phương thức, đường dẫn, mã HTTP, thời gian, `X-Request-Id`; không ghi cookie, token, nội dung request |

### 3. Hệ quả cho NestJS và nginx

| Thành phần | Thay đổi |
|---|---|
| NestJS | Lấy IP thật của người dùng từ `X-Forwarded-For` **chỉ khi** request đến từ `127.0.0.1` (Express `trust proxy` chỉ tin loopback), để nhật ký ứng dụng có IP thật khi cần điều tra sự cố; nếu không, mọi request đều mang IP `127.0.0.1` của Next.js. Chặn đăng nhập sai theo tài khoản (NFR-05-03, `failed_login_count`), không theo IP. Kiểm tra `Origin` của lệnh ghi (chống CSRF — overview mục 10) dựa trên header `Origin` do tầng chuyển tiếp gửi nguyên |
| nginx | Một định tuyến duy nhất tới Next.js; vẫn giới hạn tần suất `/api/auth/*` (đường dẫn không đổi); gửi `X-Forwarded-For`, `X-Forwarded-Proto` cho Next.js |
| Theo dõi | `GET /api/health` đi qua Next.js tới NestJS; kiểm tra được cả hai tiến trình trong một lần gọi |

## Lý do

- **Một cổng vào duy nhất:** NestJS không lộ ra Internet; mọi request từ trình duyệt đi qua cùng một chỗ, dễ kiểm soát header, cookie, nhật ký.
- **Chuyển tiếp mỏng thay vì BFF:** Next.js không thành nơi thứ hai chứa nghiệp vụ; mỗi endpoint chỉ viết một lần ở NestJS.
- **Route Handler thay vì `rewrites`:** kiểm soát được header, cookie, thời gian chờ và trả lỗi đúng định dạng khi NestJS không trả lời.
- Lỗi vẫn chuẩn hóa theo mô hình 5 tầng của ADR-0003: lỗi của NestJS đi nguyên vẹn tới `browserHttp`; lỗi của tầng chuyển tiếp cũng là problem+json.

## Hệ quả

**Tích cực:** NestJS không có bề mặt tấn công công khai; một chỗ duy nhất gắn `X-Request-Id`, giới hạn header và cookie.

**Tiêu cực và rủi ro:**

| Rủi ro | Giảm thiểu |
|---|---|
| Thêm một chặng, chậm hơn vài mili giây; Next.js gánh cả lưu lượng API | Chuyển tiếp nội bộ trên cùng máy; quy mô 200 người dùng đồng thời (NFR-01-05) đủ; kiểm thử tải ở Sprint 7 |
| Tầng chuyển tiếp làm rơi header cần thiết (ví dụ `Set-Cookie`) | Danh sách cho phép rõ ràng ở mục 2, có kiểm thử cho đăng nhập (`Set-Cookie`) và `Idempotency-Key` |
| Lỗi đường dẫn khiến tầng chuyển tiếp gọi ra ngoài (SSRF) | Địa chỉ đích cố định; từ chối đường dẫn thoát khỏi `/api/`; có kiểm thử |
| NestJS tin `X-Forwarded-For` giả mạo | Chỉ tin khi request đến từ `127.0.0.1`; NestJS không mở ra ngoài |

## Phương án đã cân nhắc

| Phương án | Lý do không chọn |
|---|---|
| nginx chuyển `/api` thẳng tới NestJS (thiết kế cũ) | Trái yêu cầu không cho trình duyệt gọi thẳng NestJS |
| `rewrites` trong `next.config.ts`, hoặc rewrite trong `proxy.ts` | Gần như trong suốt: không kiểm soát được header, cookie, thời gian chờ; không trả được lỗi đúng định dạng khi NestJS không trả lời |
| BFF theo từng tính năng trong Next.js | Thêm nơi chứa logic cần bảo vệ và kiểm thử (trái P1); mỗi endpoint viết hai lần |

## Nguồn tham khảo (29/11/2026)

- [Next.js: Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers).
- [Next.js: Proxy](https://nextjs.org/docs/app/getting-started/proxy) — Next.js 16 đổi tên `middleware.ts` thành `proxy.ts`.
- [Express: behind proxies (`trust proxy`)](https://expressjs.com/en/guide/behind-proxies.html).

# ADR-0003: Dùng TanStack Query và mô hình xử lý lỗi theo tầng ở giao diện

- **Trạng thái:** Đã chấp nhận
- **Ngày:** 29/11/2026
- **Issue:** #45 (sub-issue của #44)

## Bối cảnh

- Kiến trúc ban đầu chọn không dùng thư viện quản lý trạng thái: Server Component đọc dữ liệu, hook của module tự giữ trạng thái khi ghi dữ liệu ([overview](../overview.md) D5, mục 6.5).
- Rà soát ngày 29/11/2026 cho thấy cách đó để mỗi hook tự làm lại cùng một việc: trạng thái đang tải và lỗi, thử lại, hủy request khi đổi bộ lọc (cuộn vô hạn), không gửi trùng lệnh ghi. Lỗi giữa các tầng chưa có ranh giới rõ: Domain API và UI chưa có, API Client Layer tự điều hướng khi gặp 401.
- Yêu cầu liên quan:

| Yêu cầu | Nội dung |
|---|---|
| NFR-04-02 | Gửi lại cùng một yêu cầu không tạo giao dịch trùng |
| NFR-07-03 | Thông báo lỗi tiếng Việt, nêu cách khắc phục, không hiện thông tin kỹ thuật |
| NFR-09-01 | Nhật ký có mã định danh request |
| GEN-03, GEN-04, GEN-05, GEN-06 | Lỗi theo trường; chưa đăng nhập hoặc không đủ quyền; không lộ đối tượng ngoài quyền; xung đột khi sửa đồng thời |
| CON-02 | Chỉ tiếng Việt, không đa ngôn ngữ |
| [Quy ước API](../api-conventions.md) | Định dạng lỗi, kết quả "không đạt" trả 200, cuộn vô hạn theo con trỏ, `Idempotency-Key` |

## Quyết định

### 1. Dùng TanStack Query

| Thành phần | Lựa chọn | Phiên bản |
|---|---|---|
| Quản lý dữ liệu từ API ở giao diện | `@tanstack/react-query` | 5.x (5.108.4 tại ngày quyết định) |
| Luật lint | `@tanstack/eslint-plugin-query` | 5.x |

Quyết định D5 đổi thành: không dùng thư viện quản lý trạng thái **toàn cục của ứng dụng** (Redux, Zustand…); dữ liệu lấy từ API do TanStack Query quản lý; trạng thái thuần giao diện vẫn nằm trong component và hook.

### 2. Mô hình xử lý lỗi theo tầng

Mỗi tầng chỉ làm đúng một việc với lỗi; tầng trên không làm lại việc của tầng dưới, không làm mất thông tin lỗi, không biến lỗi thành kết quả thành công.

```
Backend API        Error Response Contract     problem+json (RFC 9457) + code + errors[]; header X-Request-Id
     ↓
API Client Layer   Error Normalization         mọi kết quả → dữ liệu đã qua schema, hoặc ApiError có kind
     ↓
SDK (Domain API)   Business Error Semantics    hàm theo endpoint; mã lỗi nghiệp vụ có kiểu
     ↓
TanStack Query     Error State & Retry Policy  trạng thái lỗi; thử lại theo kind; không gửi trùng lệnh ghi
     ↓
UI                 Error Presentation          câu thông báo, lỗi theo trường, hành động (thử lại, tải lại…)
```

| Tầng | Làm | Không làm |
|---|---|---|
| **Backend API** | Trả lỗi đúng [quy ước API](../api-conventions.md) mục 5, 6; không bao giờ trả lỗi kèm 200; gắn `X-Request-Id` cho mọi phản hồi | — |
| **API Client Layer** (`lib/api`) | Gửi request có timeout và `signal`; kiểm tra mọi 2xx bằng schema (200 có nội dung sai thành `invalid_response`); phản hồi lỗi không phải problem+json thành `http` với mã `UNEXPECTED_RESPONSE`, giữ mã HTTP thật để quy tắc thử lại áp dụng đúng; chuyển mọi thất bại thành `ApiError` với `kind`: `http`, `network`, `timeout`, `cancelled`, `invalid_response`; giữ `status`, `code`, `fieldErrors`, `requestId`, `cause` | Logic nghiệp vụ; câu chữ hiển thị; thông báo nổi; điều hướng (ngoại lệ duy nhất: `serverHttp` gọi `redirect()` khi gặp 401 lúc render, mục 5) |
| **SDK** (`features/<module>/api`) | Hàm theo endpoint với schema của endpoint, nhận `HttpClient` từ ngoài (mục 3); khai báo mã lỗi nghiệp vụ có thể gặp (kiểu từ `packages/shared/src/<module>`) để tầng trên thu hẹp kiểu | Chuẩn hóa lại lỗi HTTP; bắt lỗi rồi bỏ qua; phụ thuộc UI |
| **TanStack Query** | Giữ trạng thái lỗi; thử lại theo `kind` (mục 4); không tự thử lại lệnh ghi; truyền `signal` xuống để hủy; xử lý chung một số lỗi (mục 5) | Biến lỗi thành dữ liệu; thông báo lỗi `cancelled` |
| **UI** | Chuyển `ApiError` thành câu thông báo tiếng Việt, lỗi cạnh trường, trang 403/404, nút thử lại hoặc tải lại | Đọc cấu trúc của `fetch`; hiện mã kỹ thuật, `requestId` hay chi tiết lỗi gốc cho người dùng (mục 7) |

### 3. Hai bộ gọi HTTP, SDK và khóa truy vấn viết một lần

Máy chủ và trình duyệt mỗi bên một bộ gọi HTTP. SDK, khóa truy vấn, TanStack Query và UI không biết mình chạy ở đâu: SDK nhận bộ gọi HTTP từ ngoài.

```
lib/api/http-client.ts     type HttpClient = { request<T>(request): Promise<T> }  — thất bại luôn ném ApiError
lib/api/http.server.ts     serverHttp: gọi API_INTERNAL_URL, chuyển tiếp cookie phiên, "server-only" (cấu hình chung với tầng chuyển tiếp trong upstream.server.ts — ADR-0004)
lib/api/http.client.ts     browserHttp: gọi /api/... tương đối (Next.js chuyển tiếp tới NestJS — ADR-0004), cookie do trình duyệt gửi
          ↓ cả hai dùng chung phần lõi chuẩn hóa lỗi, chỉ khác cấu hình
features/<module>/api/<module>.api.ts      createLoansApi(http: HttpClient) → { getLoan, createLoan, … }
features/<module>/api/<module>.queries.ts  loanQueries.detail(api, id) → queryOptions({ queryKey, queryFn })
          ↓
Server Component: createLoansApi(serverHttp)      Client Component/hook: createLoansApi(browserHttp)
          └──────── cùng queryKey từ <module>.queries.ts nên hydrate đúng ────────┘
```

- Hai bộ gọi HTTP tuân theo cùng interface `HttpClient` và cùng hợp đồng `ApiError`; lỗi ra giống hệt nhau ở hai phía. Thay đổi một bộ gọi không phải sửa SDK, khóa truy vấn hay UI.
- SDK và khóa truy vấn **không import** bộ gọi HTTP nào. Mỗi module có **một** `<module>.api.ts` và **một** `<module>.queries.ts`, thay cho cặp `*.server.ts` / `*.client.ts` ở overview mục 6.3 cũ.
- Khóa truy vấn chỉ khai báo trong `<module>.queries.ts`.

### 3.1. Dùng với Server Component của Next.js

- **Đọc dữ liệu ban đầu ở Server Component bằng TanStack Query rồi hydrate** (cách TanStack Query khuyến nghị cho App Router): Server Component tạo `QueryClient` **mới cho mỗi request**, gọi `prefetchQuery` với khóa truy vấn của module (SDK dùng `serverHttp`), `dehydrate`, và bọc phần client trong `HydrationBoundary`; client dùng `useQuery` với cùng khóa nên không gọi lại ngay.
- Ở máy chủ không dùng hook; không chạy lệnh ghi; không thử lại.
- Dữ liệu bắt buộc để quyết định trang (chưa đăng nhập, không tìm thấy) dùng `fetchQuery` (ném lỗi) thay cho `prefetchQuery` (nuốt lỗi), để Server Component gọi `redirect()` hoặc `notFound()`.
- Trình duyệt dùng **một** `QueryClient` cho cả phiên. `staleTime` mặc định 30 giây; không lưu cache xuống bộ nhớ trình duyệt; xóa toàn bộ cache khi đăng xuất hoặc gặp 401 (dữ liệu theo người dùng — overview mục 6.5).
- Sau lệnh ghi thành công thì làm mới các khóa liên quan (`invalidateQueries`).

### 4. Quy tắc thử lại

| `kind` | Truy vấn (đọc) | Lệnh ghi |
|---|---|---|
| `cancelled` | Không thử lại, không coi là lỗi | Như truy vấn |
| `network`, `timeout`, `http` 5xx | Thử lại tối đa 2 lần, giãn cách 1 giây rồi 2 giây | **Không tự thử lại.** Lệnh có `Idempotency-Key` chỉ được gửi lại với **đúng khóa cũ** (khóa tạo khi bấm xác nhận, giữ tới khi có kết quả) |
| `http` 4xx, `invalid_response` | Không thử lại | Không thử lại |

### 5. Xử lý chung theo loại lỗi

| Lỗi | Ai xử lý | Cách |
|---|---|---|
| 401 ở trình duyệt | TanStack Query (`QueryCache`, `MutationCache` `onError`) | Xóa cache, chuyển về `/login?next=…`. `browserHttp` chỉ ném `ApiError`, **không tự điều hướng** |
| 401 khi render ở máy chủ | `serverHttp` | `redirect()` tới `/login?next=…`: đang render thì đây là cách duy nhất để chuyển trang |
| 401 từ `/api/auth/*` (đăng nhập sai, kích hoạt…) | Màn hình đó | Hiển thị lỗi, không chuyển trang |
| 404 khi render ở máy chủ | Server Component | `notFound()` |
| Các lỗi khác | UI của từng màn hình | Theo bảng ở mục 2 |

### 6. Câu thông báo (Localization)

Giao diện chỉ tiếng Việt (CON-02), nên "localization" ở đây là **chọn câu tiếng Việt cho từng mã lỗi**. Tầng UI chọn câu theo thứ tự:

1. Câu riêng của giao diện cho mã đó, nếu có (ví dụ `NETWORK_ERROR`, `TIMEOUT`, `VERSION_CONFLICT` kèm nút tải lại).
2. `message` của lỗi (`detail` do API gửi, đã là tiếng Việt).
3. Câu chung.

Lỗi theo trường dùng `message` trong `fieldErrors`, giống câu do form tạo bằng `toFieldErrors`.

### 7. Quy tắc an toàn

Bắt buộc ở mọi tầng; mỗi quy tắc có kiểm thử ở issue hiện thực.

| Nhóm | Quy tắc | Yêu cầu |
|---|---|---|
| **Không lộ dữ liệu giữa người dùng** | Máy chủ tạo `QueryClient` mới cho mỗi request, không có `QueryClient` dùng chung ở cấp module | NFR-05-07 |
| | Gọi API với `cache: "no-store"`; không dùng cache dữ liệu của Next.js cho dữ liệu theo người dùng | overview mục 6.5 |
| | Xóa toàn bộ cache khi đăng xuất hoặc gặp 401 (máy ở quầy thư viện dùng chung) | |
| | Không lưu cache xuống `localStorage` hay bộ nhớ trình duyệt khác | NFR-05-07 |
| | Trang cần đăng nhập trả `Cache-Control: no-store` | |
| **Bộ gọi HTTP phía máy chủ** | Chỉ gọi tới `API_INTERNAL_URL` cố định; `path` phải bắt đầu bằng `/api/`, không nhận địa chỉ đầy đủ (chặn SSRF) | |
| | Chỉ chuyển tiếp cookie phiên đăng nhập, không chuyển tiếp toàn bộ header `Cookie` | |
| | `import "server-only"`; biến môi trường không có tiền tố `NEXT_PUBLIC_` | NFR-05-12 |
| | Có thời gian chờ | |
| **Không lộ thông tin lỗi** | API trả 5xx bằng câu chung, chi tiết chỉ trong log | NFR-07-03 |
| | Truy vấn lỗi không được dehydrate vào HTML (giữ mặc định của TanStack Query) | |
| | UI không hiện `cause`, stack, mã kỹ thuật; `requestId` chỉ ghi vào log | NFR-07-03 |
| | Log không chứa mật khẩu, token, cookie | NFR-09-02 |
| **Không tin dữ liệu nhận về, không gửi trùng** | 2xx không khớp schema là lỗi `invalid_response`, không hiển thị | |
| | Lệnh ghi không tự thử lại; mượn, trả, hủy, chuyển phiếu có `Idempotency-Key` | NFR-04-02 |
| | `?next=` sau khi đăng nhập chỉ nhận đường dẫn trong site | |
| **Quyền do API quyết định** | Ẩn nút, ẩn trang ở giao diện chỉ để gọn; API kiểm tra quyền ở mọi request | NFR-05-07, overview P1, P5 |
| | Chỉ lấy trước ở máy chủ dữ liệu API trả cho chính người dùng đó | GEN-05 |
| | Cookie phiên `HttpOnly`, `SameSite=Lax`; API kiểm tra `Origin` với lệnh ghi; không lưu token trong JavaScript | overview mục 10 |

## Lý do

- Gom việc lặp lại ở mọi hook (trạng thái, thử lại, hủy, khử trùng request) vào một thư viện phổ biến, có tài liệu, có cách dùng chính thức với Next.js App Router.
- Quy tắc thử lại đặt một lần theo `kind` thay vì rải ở từng màn hình; lệnh ghi mặc định không thử lại nên không gửi trùng giao dịch (NFR-04-02).
- Truy vấn bị hủy được TanStack Query xử lý như hủy, không phải lỗi; cuộn vô hạn có sẵn `useInfiniteQuery` khớp với phân trang theo con trỏ.
- Tách điều hướng khi gặp 401 khỏi API Client Layer: tầng này chỉ chuẩn hóa lỗi, dễ kiểm thử và dùng lại.

## Hệ quả

**Tích cực:** mỗi tầng có một trách nhiệm, kiểm thử được riêng; màn hình mới chỉ cần viết hàm SDK, khóa truy vấn và phần hiển thị.

**Tiêu cực và rủi ro:**

| Rủi ro | Giảm thiểu |
|---|---|
| Thêm một thư viện và một lớp khái niệm (khóa truy vấn, cache) | Một nơi đặt khóa truy vấn cho mỗi module; luật lint của TanStack Query |
| Lộ dữ liệu giữa người dùng nếu dùng chung `QueryClient` ở máy chủ | `QueryClient` mới cho mỗi request ở máy chủ; xóa cache khi đăng xuất hoặc 401 ở trình duyệt |
| Dữ liệu cũ hiển thị sau khi ghi | Sau lệnh ghi thành công thì làm mới các khóa liên quan (`invalidateQueries`) |
| `prefetchQuery` nuốt lỗi ở máy chủ | Dữ liệu quyết định trang dùng `fetchQuery` (mục 3) |

## Phương án đã cân nhắc

| Phương án | Lý do không chọn |
|---|---|
| Giữ nguyên: Server Component đọc, hook tự giữ trạng thái (D5 cũ) | Mỗi hook tự làm lại thử lại, hủy, khử trùng; dễ sai và không nhất quán |
| SWR | Ít tính năng cho lệnh ghi và cuộn vô hạn hơn; người dùng chọn TanStack Query |
| Server Actions | Đã loại ở overview (trái nguyên tắc P1: thêm một nơi chứa nghiệp vụ) |

## Nguồn tham khảo (29/11/2026)

- npm registry: `@tanstack/react-query` 5.108.4 (hỗ trợ React 18, 19), `@tanstack/eslint-plugin-query` 5.108.4.
- [TanStack Query: Advanced Server Rendering](https://tanstack.com/query/latest/docs/framework/react/guides/advanced-ssr) — `QueryClient` theo request, `prefetchQuery`, `dehydrate`, `HydrationBoundary`.
- [TanStack Query: Query Retries](https://tanstack.com/query/latest/docs/framework/react/guides/query-retries), [Query Cancellation](https://tanstack.com/query/latest/docs/framework/react/guides/query-cancellation).

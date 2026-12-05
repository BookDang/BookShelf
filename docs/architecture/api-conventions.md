# Quy ước API — BookShelf

- **Trạng thái:** Đã thống nhất (29/11/2026)
- **Issue:** #15; mục 11 cập nhật theo #45 ([ADR-0003](adr/0003-tanstack-query.md), [ADR-0004](adr/0004-nextjs-gateway.md))
- **Liên quan:** [Kiến trúc tổng thể](overview.md) mục 6.5–6.7 (giao diện gọi API), 8 (giao tiếp API), 10 (bảo mật); [Quy ước đặt tên và viết mã](../development/coding-conventions.md) mục 5 (tên đường dẫn, trường JSON, mã lỗi); [Thiết kế cơ sở dữ liệu](database.md) (`version`, `idempotency_keys`)

Tài liệu quy định cách API nhận và trả dữ liệu, nhất là khi có lỗi, để mọi endpoint cùng một kiểu và giao diện xử lý lỗi bằng hai bộ gọi HTTP dùng chung một phần lõi (mục 11). Tên đường dẫn, trường JSON và mã lỗi theo quy ước đặt tên mục 5, không lặp lại ở đây.

## 1. Nguyên tắc

| # | Nguyên tắc |
|---|---|
| A1 | REST, dữ liệu JSON, tiền tố chung `/api`, cùng nguồn với giao diện nên không bật CORS (overview mục 8). Trình duyệt chỉ gọi Next.js; Next.js chuyển tiếp mỏng tới NestJS, giữ nguyên mã HTTP và nội dung ([ADR-0004](adr/0004-nextjs-gateway.md)) |
| A2 | **Mã HTTP cho biết kết quả.** Lỗi luôn trả mã 4xx hoặc 5xx với định dạng lỗi ở mục 5; **không bao giờ trả 200 kèm nội dung báo lỗi** (kiểu `{ "success": false }`) |
| A3 | **Phản hồi thành công trả dữ liệu trực tiếp**, không bọc trong `{ "data": … }` |
| A4 | **Kết quả "không đạt" là câu trả lời hợp lệ, không phải lỗi** khi endpoint được hỏi để kiểm tra (ví dụ độc giả có đủ điều kiện mượn không): trả 200 với trường kết quả tường minh ở mục 4, giao diện bắt buộc đọc trường đó |
| A5 | **Giao diện không tin riêng mã 200:** mọi phản hồi 2xx được kiểm tra bằng schema của endpoint; không khớp thì coi là lỗi (mục 11) |
| A6 | Kiểu request và response, schema Zod và mã lỗi định nghĩa một lần trong `packages/shared`, dùng ở cả API và giao diện (overview P6, D7) |

## 2. Phương thức và mã thành công

| Phương thức | Dùng khi | Mã thành công |
|---|---|---|
| `GET` | Đọc; không thay đổi dữ liệu | 200 |
| `POST` | Tạo mới; hành động nghiệp vụ (`POST /api/loans/{id}/cancel`) | 201 khi tạo mới, kèm đối tượng vừa tạo; 200 cho hành động trả về kết quả |
| `PATCH` | Sửa một phần, gửi kèm `version` (mục 9) | 200, kèm đối tượng sau khi sửa |
| `DELETE` | Xóa đối tượng được phép xóa (ví dụ đầu sách chưa có bản sách — BR-02-07) | 204, không có nội dung |

Không dùng `PUT`. Đường dẫn, kể cả `GET /api/me`, `/api/me/<tài-nguyên>` và `/api/auth/*`, theo quy ước đặt tên mục 5; module xử lý theo overview mục 5.3.

## 3. Phản hồi thành công

- Một đối tượng: trả thẳng đối tượng, ví dụ `{ "id": 12, "memberCode": "M000012", "fullName": "…", "version": 3 }`.
- Danh sách: theo một trong hai kiểu phân trang ở mục 3.1.
- Trường không có giá trị trả `null`, không bỏ trường, để kiểu dữ liệu trong `packages/shared` cố định.
- Thời điểm và ngày theo mục 10.

### 3.1. Phân trang

Mỗi endpoint danh sách dùng **một** trong hai kiểu, ghi rõ trong schema của endpoint; không trộn hai kiểu trong một endpoint. Cả hai kiểu: mặc định 20 dòng, tối đa 100 dòng mỗi lần (GEN-07); vượt quá 100 thì trả 400 `VALIDATION_FAILED`.

| | Theo số trang | Theo con trỏ (cuộn vô hạn) |
|---|---|---|
| Dùng cho | Bảng có nút chuyển trang và tổng số dòng, ví dụ danh sách của nhân viên, báo cáo | Danh sách tải thêm khi cuộn xuống, ví dụ kết quả tra cứu và lịch sử mượn trả trên điện thoại |
| Tham số query | `page` (từ 1, mặc định 1), `pageSize` | `cursor` (bỏ trống ở lần đầu), `limit` |
| Phản hồi | `{ "items": […], "page": 1, "pageSize": 20, "totalItems": 135 }` | `{ "items": […], "nextCursor": "eyJr…" }`; `nextCursor` là `null` khi đã hết |
| Trang hoặc con trỏ vượt quá dữ liệu | `page` lớn hơn số trang: `items` rỗng, 200 | Không xảy ra: chỉ dùng `nextCursor` API trả về |
| Khi dữ liệu thay đổi giữa hai lần tải | Có thể lặp hoặc bỏ sót dòng; chấp nhận được với bảng | **Không lặp, không bỏ sót** |

**Con trỏ:**

- Do API tạo; giao diện chỉ lưu và gửi lại, không đọc hay tự tạo.
- Là chuỗi base64url mã hóa giá trị khóa sắp xếp và `id` của dòng cuối vừa trả (phân trang theo khóa, keyset).
- Thứ tự sắp xếp luôn kết thúc bằng `id` để mọi dòng có vị trí xác định. Ví dụ tra cứu theo mức độ phù hợp sắp theo (điểm phù hợp, `id`).
- Con trỏ hỏng hoặc không thuộc đúng endpoint và tham số lọc hiện tại: 400 `VALIDATION_FAILED`, lỗi ở trường `cursor`.
- Đổi điều kiện lọc hoặc sắp xếp thì bắt đầu lại từ đầu, không gửi con trỏ cũ.

Cuộn vô hạn không có tổng số dòng. Màn hình cần hiển thị tổng số (ví dụ "135 kết quả") thì endpoint dùng phân trang theo số trang, hoặc có một endpoint đếm riêng.

## 4. Kết quả "không đạt" và cảnh báo (trả 200)

Dùng cho endpoint **hỏi để kiểm tra** hoặc thao tác **cho phép làm tiếp kèm cảnh báo**. Lý do luôn có `code` (mã máy đọc, `UPPER_SNAKE_CASE`) và `message` (câu tiếng Việt để hiển thị).

| Trường hợp | Phản hồi |
|---|---|
| Kiểm tra điều kiện mượn của độc giả (FR-04-10), `GET /api/members/{id}/loan-eligibility` | `{ "eligible": false, "reasons": [{ "code": "MEMBER_HAS_OVERDUE_ITEMS", "message": "Độc giả đang có 2 lượt mượn quá hạn" }], "remainingLoans": 3 }` |
| Quét bản sách ở quầy (FR mục 4.8 bước 2) | `{ "eligible": false, "reasons": [{ "code": "COPY_NOT_ELIGIBLE", "message": "Bản sách đang được mượn, không cho mượn được" }], "copy": null }`. Khi đạt: `{ "eligible": true, "reasons": [], "copy": { "id": 15, "copyCode": "…", … } }`, `copy` là bản sách để thêm vào giỏ |
| Chuyển phiếu khi độc giả mới không đủ điều kiện (BR-05-19): chỉ cảnh báo | Phiếu mới và `"warnings": [{ "code": "…", "message": "…" }]` |

Kiểu dùng chung trong `packages/shared`: `CheckResult = { eligible: boolean; reasons: Reason[] }`, `Reason = { code: string; message: string }`; trường `warnings: Reason[]` thêm vào phản hồi khi có. Khi `eligible` là `true` thì `reasons` là mảng rỗng.

Schema của từng endpoint thu hẹp `code` của lý do về đúng mã nghiệp vụ của module bằng `z.enum`, ví dụ `loanEligibilityResponseSchema` chỉ nhận mã trong `LOAN_ERROR_CODE`. Nhờ đó giao diện rẽ nhánh theo `code` có kiểm tra kiểu. API và giao diện luôn triển khai cùng lúc, nên một mã giao diện không biết là hợp đồng bị phá: phản hồi thành lỗi `invalid_response` (mục 11.2) thay vì hiển thị một lý do không xử lý được.

**Phân biệt với lỗi:** kiểm tra lúc **hỏi** (quét bản sách) trả 200 với `eligible: false`; kiểm tra lúc **thực hiện** (xác nhận phiếu mượn) mà không đạt thì thao tác bị từ chối và trả lỗi 422 (mục 6), vì không có gì được lưu.

**Phản hồi cố ý giống nhau:** yêu cầu khôi phục mật khẩu (FR mục 4.3) luôn trả 202 với cùng nội dung, dù email có tài khoản hay không, để không lộ email nào đã đăng ký. Đây không phải trường hợp "không đạt"; giao diện chỉ hiển thị thông báo chung.

## 5. Định dạng lỗi

Theo [RFC 9457 "Problem Details for HTTP APIs"](https://www.rfc-editor.org/rfc/rfc9457), header `Content-Type: application/problem+json`, thêm hai trường riêng `code` và `errors`:

```json
{
  "type": "about:blank",
  "title": "Bad Request",
  "status": 400,
  "detail": "Dữ liệu không hợp lệ",
  "code": "VALIDATION_FAILED",
  "errors": [
    { "field": "email", "code": "INVALID_FORMAT", "message": "Email không đúng định dạng" },
    { "field": "items.1.copyCode", "code": "REQUIRED", "message": "Vui lòng nhập mã bản sách" }
  ]
}
```

| Trường | Ý nghĩa |
|---|---|
| `type` | Luôn `about:blank` (RFC 9457 mục 4.2.1): ý nghĩa cụ thể nằm ở `code` |
| `title` | Tên chuẩn của mã HTTP (`Bad Request`, `Not Found`…); không hiển thị cho người dùng |
| `status` | Mã HTTP, giống mã của phản hồi |
| `detail` | **Câu tiếng Việt hiển thị cho người dùng** (GEN-03), không chứa thông tin kỹ thuật (NFR-07-03) |
| `code` | Mã lỗi `UPPER_SNAKE_CASE` (quy ước mục 5); giao diện dùng khi cần xử lý riêng, ví dụ `VERSION_CONFLICT` thì đề nghị tải lại |
| `errors` | Chỉ có khi lỗi gắn với từng trường: `field` là đường dẫn trường trong request (dấu chấm, chỉ số mảng bắt đầu từ 0), `code`, `message` tiếng Việt. Giao diện hiển thị `message` cạnh đúng trường (overview mục 6.7) |

Lỗi 500 chỉ trả `detail` chung ("Đã xảy ra lỗi, vui lòng thử lại sau"); chi tiết chỉ ghi vào nhật ký ứng dụng, không trả cho người dùng.

## 6. Mã HTTP và mã lỗi chung

| Mã HTTP | `code` | Khi nào |
|---|---|---|
| 400 | `VALIDATION_FAILED` | Dữ liệu không qua schema (sai kiểu, thiếu trường, sai định dạng, ngoài giới hạn, kể cả `pageSize` hoặc `limit` > 100 và con trỏ hỏng); kèm `errors` (GEN-01, GEN-03). Nội dung request không đọc được (JSON hỏng) cũng trả mã này nhưng không có `errors`, vì không gắn được với trường nào |
| 400 | `IDEMPOTENCY_KEY_REQUIRED` | Thao tác bắt buộc có `Idempotency-Key` mà thiếu hoặc sai định dạng (mục 8) |
| 401 | `UNAUTHENTICATED` | Chưa đăng nhập hoặc phiên đã hết hạn (GEN-04, NFR-05-04) |
| 401 | `INVALID_CREDENTIALS` | Sai email hoặc mật khẩu khi đăng nhập; thông báo chung, không nói trường nào sai (FR mục 4.2) |
| 403 | `FORBIDDEN` | Đã đăng nhập nhưng vai trò không được làm thao tác (GEN-04); hoặc request thay đổi dữ liệu có header `Origin` khác nguồn (chống CSRF — overview mục 10) |
| 404 | `NOT_FOUND` | Đối tượng không tồn tại **hoặc** ngoài phạm vi quyền của người dùng: cùng một phản hồi, không tiết lộ đối tượng có tồn tại hay không (GEN-05) |
| 409 | `VERSION_CONFLICT` | `version` gửi lên khác bản hiện tại (GEN-06, mục 9) |
| 409 | Mã nghiệp vụ, ví dụ `COPY_ALREADY_RETURNED` | Xung đột với trạng thái hiện tại do thao tác khác vừa xảy ra (BR-06-03, NFR-04-04) |
| 409 | Mã của ràng buộc duy nhất, ví dụ `EMAIL_ALREADY_USED` | Trùng giá trị phải duy nhất; kèm `errors` chỉ trường bị trùng (BR-01-02, BR-02-13) |
| 409 | `DUPLICATE_VALUE` | Lưới an toàn: lỗi trùng của PostgreSQL (`23505`) mà Service chưa chuyển thành mã nghiệp vụ; kèm `errors` chỉ trường bị trùng, không nhắc lại giá trị (overview mục 5.4) |
| 409 | `CONCURRENT_UPDATE` | Lưới an toàn: deadlock (`40P01`) hoặc xung đột tuần tự hóa (`40001`) của PostgreSQL; người dùng thử lại (overview mục 5.4) |
| 413 | `PAYLOAD_TOO_LARGE` | Nội dung request vượt giới hạn kích thước |
| 422 | Mã nghiệp vụ, ví dụ `LOAN_LIMIT_EXCEEDED`, `MEMBER_NOT_ACTIVE` | Dữ liệu hợp lệ về dạng nhưng vi phạm quy tắc nghiệp vụ nên thao tác bị từ chối (BR-05-05, BR-04-02…) |
| 422 | `IDEMPOTENCY_KEY_REUSED` | Cùng `Idempotency-Key` nhưng nội dung request khác lần trước (mục 8) |
| 429 | `TOO_MANY_LOGIN_ATTEMPTS` | Đăng nhập sai quá ngưỡng, tạm chặn (NFR-05-03); kèm header `Retry-After` (giây) |
| 4xx khác | `REQUEST_REJECTED` | Lỗi 4xx do framework trả mà không thuộc các dòng trên; cả 405 do tầng chuyển tiếp của Next.js trả khi phương thức không được hỗ trợ (ADR-0004) |
| 500 | `INTERNAL_ERROR` | Lỗi không lường trước |
| 502 | `UPSTREAM_UNAVAILABLE` | Do tầng chuyển tiếp của Next.js trả: không kết nối được NestJS (ADR-0004) |
| 504 | `UPSTREAM_TIMEOUT` | Do tầng chuyển tiếp của Next.js trả: NestJS không trả lời trong thời gian chờ (ADR-0004) |

Mã nghiệp vụ của từng module định nghĩa trong `packages/shared/src/<module>/` khi hiện thực nghiệp vụ đó, để API và giao diện dùng chung một danh sách mã. Câu thông báo tiếng Việt (`detail`, `message`) do API tạo khi trả lỗi hoặc lý do, vì câu có thể chứa số liệu (ví dụ "Độc giả đang có 2 lượt mượn quá hạn"); giao diện hiển thị câu đó hoặc câu riêng của mình cho mã đó (mục 11.5).

**Ngoại lệ có chủ ý:** `GET /api/health` trả `{ "status", "database" }` với 200 hoặc 503 (overview mục 5.4), không theo định dạng lỗi, để công cụ theo dõi đọc được đơn giản.

## 7. Kiểm tra đầu vào

- Mọi body, tham số query và tham số đường dẫn được kiểm tra ở API bằng schema Zod trong `packages/shared` (GEN-01), qua pipe toàn cục (overview mục 5.4); sai thì trả 400 `VALIDATION_FAILED` kèm `errors`.
- Handler khai báo body, query và tham số đường dẫn bằng class tạo từ schema qua `createSchemaClass`; pipe đọc schema từ class đó. Thiếu class thì pipe báo lỗi ngay khi chạy, để không handler nào bỏ sót việc kiểm tra:

| Nhận gì | Tên class | Ví dụ |
|---|---|---|
| Body | `<Hành-động><Đối-tượng>Body` | `class CreateLoanBody extends createSchemaClass(createLoanInputSchema) {}` dùng trong `@Body() body: CreateLoanBody` |
| Query | `<Đối-tượng>Query`, hoặc `<Hành-động><Đối-tượng>Query` khi cần phân biệt | `@Query() query: TitlesQuery` |
| Tham số đường dẫn | `<Đối-tượng>Params` | `@Param() params: LoanParams` |

- Handler nhận dữ liệu đã qua schema: đã loại khoảng trắng, đã gán giá trị mặc định, đã bỏ trường thừa.
- Trường văn bản được loại khoảng trắng đầu và cuối trước khi kiểm tra (`z.string().trim()` — GEN-02).
- Trường không có trong schema bị loại bỏ, không được lưu.
- Câu thông báo lỗi theo trường viết bằng tiếng Việt, do hàm `toFieldErrors` trong `packages/shared` tạo cho các kiểm tra có sẵn của Zod; form ở giao diện dùng cùng hàm nên hiển thị cùng câu. Kiểm tra tự viết (`refine`, ví dụ số kiểm tra của ISBN) phải tự đưa câu tiếng Việt qua `message`, và có thể chọn `code` qua `params: { fieldCode }` (mặc định `INVALID_FORMAT`).
- `code` của lỗi theo trường:

| `code` | Khi nào |
|---|---|
| `REQUIRED` | Thiếu trường bắt buộc |
| `INVALID_TYPE` | Sai kiểu (gửi chữ cho trường số…) |
| `INVALID_FORMAT` | Sai định dạng (email, ISBN, ngày…) |
| `TOO_SHORT`, `TOO_LONG` | Chuỗi hoặc danh sách ngắn hơn, dài hơn giới hạn |
| `TOO_SMALL`, `TOO_BIG` | Số nhỏ hơn, lớn hơn giới hạn |
| `INVALID_OPTION` | Giá trị không thuộc danh sách cho phép |
| `ALREADY_EXISTS` | Trùng giá trị phải duy nhất (dùng với 409) |

## 8. Chống gửi trùng (`Idempotency-Key`)

Bắt buộc với các thao tác mượn, trả, hủy phiếu, chuyển phiếu (overview mục 8, NFR-04-02).

| Nội dung | Quy định |
|---|---|
| Giá trị | UUID do giao diện tạo **mỗi lần người dùng bấm xác nhận**; gửi lại (bấm lặp, mạng chập chờn) dùng lại đúng giá trị đó |
| Phạm vi | Theo tài khoản: cùng giá trị ở hai tài khoản là hai khóa khác nhau |
| Thiếu hoặc sai định dạng | 400 `IDEMPOTENCY_KEY_REQUIRED` |
| Gửi lại cùng khóa, cùng nội dung | Trả **đúng** mã HTTP và nội dung đã lưu của lần đầu, kể cả lỗi nghiệp vụ 4xx sau khi đã nhận khóa; thêm header `Idempotency-Replayed: true`. Lỗi xảy ra trước khi nhận khóa và lỗi 5xx không được lưu |
| Cùng khóa, nội dung khác | 422 `IDEMPOTENCY_KEY_REUSED` |
| Lưu trữ | Bảng `idempotency_keys` ([database.md](database.md) mục 4.16), giữ 24 giờ (overview mục 11). Nhận khóa và thực hiện nghiệp vụ trong cùng một giao dịch (overview D11); nghiệp vụ chạy trong một savepoint. Thành công: lưu kết quả và commit. Lỗi nghiệp vụ 4xx: quay lui về savepoint để bỏ mọi thay đổi nghiệp vụ, lưu mã HTTP và nội dung lỗi, rồi commit. Lỗi 5xx: quay lui toàn bộ, không lưu gì, để lần gửi lại được xử lý lại (overview mục 9.2). Hiện thực ở Sprint 4 |

## 9. Chống ghi đè (`version`)

- `GET` một đối tượng sửa được trả kèm `version` (cột `version`, [database.md](database.md) DB6).
- `PATCH` bắt buộc gửi `version` đã đọc. Khác bản hiện tại thì trả 409 `VERSION_CONFLICT`, `detail` "Dữ liệu đã được người khác thay đổi. Vui lòng tải lại trước khi sửa." (GEN-06).
- Thành công trả đối tượng với `version` mới.

## 10. Ngày giờ

| Loại | Trong JSON và tham số query | Ví dụ |
|---|---|---|
| Thời điểm | Chuỗi ISO 8601 theo UTC, có `Z`; tên trường kết thúc bằng `At` | `"dueAt": "2026-12-13T16:59:59.000Z"` |
| Ngày (không có giờ) | `YYYY-MM-DD`; tên trường kết thúc bằng `Date`. Ngày trong tham số báo cáo (`fromDate`, `toDate`) hiểu theo múi giờ thư viện (UTC+7 — BP-12) | `"birthDate": "2001-05-20"` |

Giao diện hiển thị thời điểm theo `dd/MM/yyyy HH:mm`, múi giờ UTC+7 (GEN-08), bằng hàm định dạng trong `packages/shared`; API không trả chuỗi đã định dạng.

## 11. Phía giao diện: xử lý lỗi theo tầng

Theo [ADR-0003](adr/0003-tanstack-query.md) (mô hình 5 tầng, TanStack Query) và [ADR-0004](adr/0004-nextjs-gateway.md) (Next.js là cổng duy nhất). Mỗi tầng chỉ làm đúng việc của mình; không tầng nào nuốt lỗi hay biến lỗi thành kết quả thành công.

```
Backend API (NestJS)      Error Response Contract     mục 5, 6; header X-Request-Id
   ↓ (qua tầng chuyển tiếp của Next.js: giữ nguyên mã và nội dung; tự trả 502/504 khi NestJS không trả lời)
API Client Layer          Error Normalization         lib/api: serverHttp, browserHttp → dữ liệu đã qua schema hoặc ApiError
   ↓
SDK                       Business Error Semantics    features/<module>/api/<module>.api.ts (mục 11.6)
   ↓
TanStack Query            Error State & Retry Policy  khóa trong <module>.queries.ts
   ↓
UI                        Error Presentation          câu thông báo, lỗi theo trường, hành động
```

### 11.1. Hai bộ gọi HTTP

| Bộ gọi | Chạy ở | Gọi tới | Dùng cho |
|---|---|---|---|
| `serverHttp` | Máy chủ Next.js (Server Component) | NestJS trực tiếp qua `API_INTERNAL_URL`; chỉ chuyển tiếp cookie phiên | Dữ liệu ban đầu của trang |
| `browserHttp` | Trình duyệt | `/api/...` tương đối, do tầng chuyển tiếp của Next.js nhận | Truy vấn và lệnh ghi qua TanStack Query |

Cả hai theo interface `HttpClient` và dùng chung một phần lõi chuẩn hóa lỗi (`createHttpClient` trong `lib/api/http-core.ts`; ADR-0003 gọi tệp này là `http-client.ts`, đổi tên để không nhầm với `http.client.ts`), nên lỗi ra giống hệt nhau ở hai phía. SDK nhận `HttpClient` từ ngoài, không import bộ gọi nào. Thời gian chờ là **30 giây** (`REQUEST_TIMEOUT_MS`), giống nhau ở hai bộ gọi và tầng chuyển tiếp. Đường dẫn không bắt đầu bằng `/api/` là lỗi lập trình: bộ gọi ném `TypeError` ngay, không gửi request và không tạo `ApiError`.

Tầng chuyển tiếp `app/api/[...path]` **không phải** bộ gọi HTTP và không dùng `serverHttp`: chuyển nguyên request và phản hồi, không kiểm tra schema, không đổi lỗi. Nó chỉ dùng chung với `serverHttp` phần cấu hình phía máy chủ trong `lib/api/upstream.server.ts`: địa chỉ, kiểm tra đường dẫn, lọc cookie, `X-Request-Id`, thời gian chờ (ADR-0004). Giới hạn kích thước request của tầng chuyển tiếp là **100 KB**, bằng giới hạn JSON mặc định của NestJS; vượt thì trả 413 `PAYLOAD_TOO_LARGE`. HEAD, OPTIONS và PUT trả 405 `REQUEST_REJECTED`.

### 11.2. `ApiError` do API Client Layer tạo

| Tình huống | `kind` | `status` | `code` |
|---|---|---|---|
| Phản hồi lỗi problem+json (từ NestJS hoặc tầng chuyển tiếp) | `http` | Mã HTTP | `code` trong nội dung |
| Lỗi không phải problem+json (ví dụ trang HTML 502 từ nginx khi Next.js đang khởi động lại) | `http` | Mã HTTP | `UNEXPECTED_RESPONSE`; giữ mã HTTP thật nên 5xx vẫn được thử lại (mục 11.3) |
| **2xx nhưng nội dung không khớp schema của endpoint** (trang HTML, `{ "success": false }`, sai dạng) | `invalid_response` | `null` | `UNEXPECTED_RESPONSE` |
| Không gửi được request | `network` | `null` | `NETWORK_ERROR` |
| Quá thời gian chờ | `timeout` | `null` | `TIMEOUT` |
| Request bị hủy (đổi trang, đổi bộ lọc, TanStack Query hủy) | `cancelled` | `null` | `REQUEST_CANCELLED` |

`ApiError` giữ thêm `fieldErrors` (từ `errors`), `requestId` (từ header `X-Request-Id`), `path` (đường dẫn API đã gọi, để nhận ra 401 của `/api/auth/*` ở mục 11.4 và để ghi log) và `cause` (lỗi gốc, chỉ để ghi log). Khi phản hồi lỗi là problem+json (từ NestJS hoặc tầng chuyển tiếp), `message` là `detail` tiếng Việt trong đó. Mọi trường hợp còn lại, tức các mã chỉ do giao diện tạo ở bảng trên, `message` là mô tả kỹ thuật bằng tiếng Anh, chỉ để ghi log: tầng bộ gọi không viết câu cho người dùng (ADR-0003 mục 2), tầng UI chọn câu theo `code` (mục 11.5). 204 không đọc nội dung. Kết quả "không đạt" (200, `eligible: false`) khớp schema nên là dữ liệu, không phải lỗi (mục 4).

`UNEXPECTED_RESPONSE`, `NETWORK_ERROR`, `TIMEOUT`, `REQUEST_CANCELLED` chỉ do giao diện tạo, API không bao giờ trả.

### 11.3. Thử lại (TanStack Query)

| `kind` | Truy vấn (đọc) | Lệnh ghi |
|---|---|---|
| `cancelled` | Không thử lại, không coi là lỗi | Như truy vấn |
| `network`, `timeout`, `http` 5xx (kể cả 502, 504 của tầng chuyển tiếp) | Thử lại tối đa 2 lần, giãn cách 1 giây rồi 2 giây | Không tự thử lại; lệnh có `Idempotency-Key` chỉ được gửi lại với đúng khóa cũ |
| `http` 4xx, `invalid_response` | Không thử lại | Không thử lại |

Ở máy chủ không thử lại.

**Hiện thực** (`apps/web/src/lib/query/`):

- `retry.ts`: `isRetryableError`, `shouldRetryQuery` (tối đa `MAX_QUERY_RETRIES` = 2), `queryRetryDelay` (1 giây, 2 giây). Lỗi không phải `ApiError` (lỗi lập trình) không được thử lại.
- `query-client.ts`:
  - `createBrowserQueryClient({ onSessionExpired })`: `QueryClient` duy nhất của tab trình duyệt; truy vấn dùng quy tắc thử lại ở trên, `staleTime` 30 giây; lệnh ghi `retry: false`; xử lý 401 ở mục 11.4.
  - `createServerQueryClient()`: tạo mới cho mỗi request ở Server Component, không thử lại.
  - Khai báo kiểu lỗi mặc định của TanStack Query là `ApiError`.
- `QueryProvider.tsx`: tạo `QueryClient` của trình duyệt một lần (`useState`), bọc ứng dụng trong `app/layout.tsx`; khi mất phiên thì tải lại trang tại `/login?next=…` (`buildSignInPath`), nên không còn dữ liệu của phiên cũ trong bộ nhớ.
- Lệnh ghi có `Idempotency-Key`: hook của màn hình tạo khóa khi người dùng bấm xác nhận, giữ nguyên khi người dùng bấm gửi lại sau lỗi `network`, `timeout`, 5xx, và chỉ bỏ khóa khi có kết quả (overview mục 6.3). Hiện thực cùng các thao tác mượn, trả, hủy, chuyển phiếu (Sprint 4, mục 12).

**Đọc dữ liệu ban đầu ở Server Component** (ADR-0003 mục 3.1):

```tsx
// app/staff/members/[id]/page.tsx
const queryClient = createServerQueryClient();
const loansApi = createLoansApi(serverHttp);
await queryClient.prefetchQuery(loanQueries.eligibility(loansApi, memberId)); // lỗi không ném, không vào HTML
return (
  <HydrationBoundary state={dehydrate(queryClient)}>
    <MemberEligibilityPanel memberId={memberId} /> {/* useQuery(loanQueries.eligibility(createLoansApi(browserHttp), memberId)) */}
  </HydrationBoundary>
);
```

`prefetchQuery` không ném lỗi và truy vấn lỗi không được dehydrate (ADR-0003 mục 7), nên trình duyệt tự gọi lại và hiển thị lỗi theo mục 11.5. Dữ liệu quyết định trang dùng `fetchQuery` (ném `ApiError`) để gọi `notFound()` hoặc để `serverHttp` chuyển trang khi gặp 401.

### 11.4. Xử lý chung

| Lỗi | Ai xử lý | Cách |
|---|---|---|
| 401 ở trình duyệt (trừ `/api/auth/*`) | TanStack Query (`QueryCache`, `MutationCache` `onError`, dùng `isSessionExpired` trong `lib/api`) | Xóa cache, chuyển về `/login?next=…` (chỉ nhận đường dẫn trong site); nhiều request cùng gặp 401 chỉ chuyển trang một lần |
| 401 khi render ở máy chủ | `serverHttp` | `redirect()` tới `/login?next=…` |
| 401 từ `/api/auth/*` | Màn hình đó | Hiển thị lỗi, không chuyển trang |
| 404 khi render ở máy chủ | Server Component (`fetchQuery`) | `notFound()` |

### 11.5. Hiển thị (UI)

- Câu thông báo chọn theo thứ tự: câu riêng của giao diện cho mã đó (ví dụ `NETWORK_ERROR`, `TIMEOUT`, `VERSION_CONFLICT` kèm nút tải lại), rồi `message` của lỗi (`detail` tiếng Việt của API), rồi câu chung. Mọi mã chỉ do giao diện tạo (`UNEXPECTED_RESPONSE`, `NETWORK_ERROR`, `TIMEOUT`) phải có câu riêng, vì `message` của chúng là tiếng Anh và không bao giờ được hiển thị. Chỉ tiếng Việt (CON-02).
- Lỗi có `fieldErrors` hiển thị cạnh từng trường; 403 hiện trang không có quyền; 404 hiện trang không tìm thấy; `network`, `timeout`, 5xx kèm nút thử lại; `cancelled` không hiện gì.
- Không hiện `cause`, stack, `requestId` hay mã kỹ thuật cho người dùng (NFR-07-03).

**Hiện thực** (`apps/web/src/lib/errors/`): `presentError(error, { messages })` là nơi duy nhất chuyển lỗi thành thứ người dùng thấy; màn hình chỉ vẽ theo kết quả.

| Lỗi | Kết quả `presentError` |
|---|---|
| `cancelled` | `{ kind: "silent" }`: không hiện gì |
| 403 | `{ kind: "forbidden", message }`: trang không có quyền, hoặc câu tại chỗ của dữ liệu |
| 404 | `{ kind: "not_found", message }`: trang không tìm thấy, hoặc câu tại chỗ (ví dụ mã độc giả không tồn tại ở quầy mượn) |
| Còn lại | `{ kind: "message", message, fieldErrors, action }`: `fieldErrors` là bảng `đường dẫn trường → câu` (mỗi trường một câu, câu đầu tiên); `action` là `retry` (`network`, `timeout`, `invalid_response`, 5xx), `reload` (`VERSION_CONFLICT`), `sign_in` (mất phiên), hoặc `none` |

- Câu chung của giao diện nằm trong `error-messages.ts` (`ERROR_MESSAGES`, `GENERIC_ERROR_MESSAGE`). Màn hình truyền `messages` để dùng câu riêng cho mã nghiệp vụ của module; câu đó được ưu tiên trước câu chung và `detail` của API.
- Lỗi không phải `ApiError` (lỗi lập trình) hiện câu chung kèm nút thử lại.
- Component hiển thị thuộc khung giao diện #19 và dùng `presentError`: thông báo nổi `showErrorToast` (organism `Toaster`, cho thao tác thất bại mà màn hình không có chỗ hiện lỗi), trạng thái lỗi `ErrorState` (nút thử lại, tải lại, đăng nhập lại), lỗi cạnh trường qua `FormField`, `error.tsx`, `not-found.tsx`, trang không có quyền.

Cuộn vô hạn: dùng `useInfiniteQuery`, `getNextPageParam` trả `nextCursor`; dừng khi `nextCursor` là `null`; đổi điều kiện lọc là đổi khóa truy vấn, nên tải lại từ đầu (mục 3.1).

### 11.6. SDK theo module (Domain API)

Tầng nằm giữa API Client Layer và TanStack Query (ADR-0003 mục 2, 3). Mẫu: `apps/web/src/features/loans/api/`.

**Cách viết:** viết tay trong từng module, không khai báo endpoint chung trong `packages/shared`. Mỗi module có đúng hai tệp:

| Tệp | Chứa | Ví dụ |
|---|---|---|
| `<module>.api.ts` | `create<Module>Api(http: HttpClient)` trả về các hàm theo endpoint. Mỗi hàm gọi `http.request` với `path`, schema của endpoint trong `packages/shared`, `signal` (và `idempotencyKey` khi có, mục 8) | `createLoansApi(http).checkLoanEligibility(memberId, { signal })` |
| `<module>.queries.ts` | Khóa truy vấn (`<module>Keys`), nơi duy nhất khai báo khóa của module; định nghĩa truy vấn bằng `queryOptions()`, nhận SDK đã tạo (`<module>Queries`) và chuyển `signal` của TanStack Query xuống SDK | `loanKeys.eligibility(12)` → `["loans", "eligibility", 12]`; `loanQueries.eligibility(api, 12)` |

`index.ts` của module export SDK, khóa và định nghĩa truy vấn cho Server Component và hook dùng.

**Quy tắc:**

- SDK nhận `HttpClient` từ người gọi: Server Component truyền `serverHttp`, hook truyền `browserHttp`. Trong `features/*/api/`, ESLint cấm import `lib/api/http.server`, `lib/api/http.client`, và `serverHttp`, `browserHttp` từ `@/lib/api`.
- SDK **không bắt lỗi**: mọi `ApiError` từ API Client Layer đi nguyên lên tầng trên, không đổi `kind`, `code`, `fieldErrors`, `requestId`. SDK không kiểm tra lại mã HTTP, không viết câu thông báo, không dùng React.
- Kết quả "không đạt" (mục 4) là dữ liệu trả về, không phải lỗi.

**Mã lỗi nghiệp vụ có kiểu:**

- Mã nghiệp vụ của module khai báo một lần trong `packages/shared/src/<module>/<module>.constants.ts` dưới dạng đối tượng `as const` (ví dụ `LOAN_ERROR_CODE`), dùng chung cho API (khi trả lỗi 422 hoặc lý do ở mục 4) và giao diện.
- Với hàm có lỗi mà màn hình cần xử lý riêng, SDK export danh sách mã đó: `<TÊN_HÀM>_ERROR_CODES` (mảng `as const`) và kiểu `<TênHàm>ErrorCode`. Danh sách có thể gồm mã chung (ví dụ `NOT_FOUND`) và mã nghiệp vụ. Mã không có trong danh sách đi theo xử lý chung (mục 11.4, 11.5).
- Tầng trên thu hẹp lỗi bằng `isApiErrorCode(error, codes)` trong `lib/api`: chỉ đúng khi lỗi là `ApiError` có mã nằm trong `codes`, sau đó `error.code` có kiểu là đúng các mã đó. Luôn truyền hằng, không viết chuỗi, để gõ sai mã thì kiểm tra kiểu báo lỗi.

```ts
const api = createLoansApi(browserHttp);
try {
  return await api.checkLoanEligibility(memberId, { signal });
} catch (error) {
  if (isApiErrorCode(error, CHECK_LOAN_ELIGIBILITY_ERROR_CODES)) {
    // error.code: "NOT_FOUND"
  }
  throw error;
}
```

**Kiểm thử:** SDK kiểm thử với `HttpClient` giả (đúng `path`, schema, `signal`; `ApiError` đi qua nguyên vẹn) và một trường hợp với `createHttpClient` để đối chiếu schema của endpoint; khóa truy vấn kiểm thử dạng khóa và việc chuyển `signal`.

## 12. Hiện thực

| Phần | Nơi đặt | Issue |
|---|---|---|
| Schema và kiểu dùng chung: định dạng lỗi, mã lỗi chung, hai kiểu phân trang, `CheckResult` | `packages/shared/src/common/` | #15 |
| Mã hóa và giải mã con trỏ (keyset) | `apps/api/src/common/` | #15 (hàm dùng chung); từng endpoint khi hiện thực |
| Pipe kiểm tra đầu vào bằng Zod, exception filter chuyển mọi lỗi về định dạng mục 5 | `apps/api/src/common/` | #15 |
| Bộ gọi HTTP dùng chung của giao diện, phiên bản đầu (đã được thay bởi dòng dưới) | `apps/web/src/lib/api/` | #15 |
| `serverHttp`, `browserHttp`, `ApiError` có `kind`, timeout, hủy, `X-Request-Id`; `upstream.server.ts` và tầng chuyển tiếp `app/api/[...path]` (mục 11.1, 11.2, ADR-0004); NestJS gắn `X-Request-Id` cho mọi phản hồi và chỉ tin `X-Forwarded-For` từ loopback | `apps/web/src/lib/api/`, `apps/web/src/app/api/`, `apps/api/src/common/logging/`, `apps/api/src/main.ts` | #46 |
| SDK theo module, mã lỗi nghiệp vụ có kiểu (mục 11.6): `isApiErrorCode`, luật ESLint cho `features/*/api/`, schema lý do có kiểu, module mẫu `features/loans/api/` | `apps/web/src/lib/api/`, `apps/web/src/features/<module>/api/`, `packages/shared/src/<module>/`, `eslint.config.mjs` | #47 |
| TanStack Query: `QueryClient` cho trình duyệt và máy chủ, quy tắc thử lại, xử lý chung 401, `QueryProvider`, đọc trước ở Server Component rồi hydrate (mục 11.3, 11.4); `ApiError.path` và `isSessionExpired` | `apps/web/src/lib/query/`, `apps/web/src/lib/api/`, `apps/web/src/app/layout.tsx` | #48 |
| Hiển thị lỗi (mục 11.5): `presentError`, câu thông báo chung | `apps/web/src/lib/errors/` | #49 |
| Component hiển thị lỗi (`ErrorState`, `FormField`), `error.tsx`, `not-found.tsx`, trang không có quyền, lỗi của API cạnh trường trong form đăng nhập | `apps/web/src/components/`, `apps/web/src/app/`, `apps/web/src/features/auth/` | #19 (#58, #59) |
| Schema đăng nhập và người dùng hiện tại (`loginRequestSchema`, `currentUserSchema`), tên cookie phiên; SDK `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/me` phía giao diện | `packages/shared/src/auth/`, `apps/web/src/features/auth/api/` | #59 (API: Sprint 1) |
| Xác thực, kiểm tra `Origin`, giới hạn đăng nhập sai | `auth`, `common` | Sprint 1 |
| `Idempotency-Key` | `common` (`IdempotencyService`) | Sprint 4 |
| Mã nghiệp vụ của từng module | `packages/shared/src/<module>/` | Khi hiện thực nghiệp vụ |

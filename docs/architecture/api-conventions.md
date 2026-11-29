# Quy ước API — BookShelf

- **Trạng thái:** Đã thống nhất (29/11/2026)
- **Issue:** #15
- **Liên quan:** [Kiến trúc tổng thể](overview.md) mục 6.5–6.7 (giao diện gọi API), 8 (giao tiếp API), 10 (bảo mật); [Quy ước đặt tên và viết mã](../development/coding-conventions.md) mục 5 (tên đường dẫn, trường JSON, mã lỗi); [Thiết kế cơ sở dữ liệu](database.md) (`version`, `idempotency_keys`)

Tài liệu quy định cách API nhận và trả dữ liệu, nhất là khi có lỗi, để mọi endpoint cùng một kiểu và giao diện xử lý lỗi bằng một bộ gọi HTTP dùng chung. Tên đường dẫn, trường JSON và mã lỗi theo quy ước đặt tên mục 5, không lặp lại ở đây.

## 1. Nguyên tắc

| # | Nguyên tắc |
|---|---|
| A1 | REST, dữ liệu JSON, tiền tố chung `/api`, cùng nguồn với giao diện nên không bật CORS (overview mục 8) |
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
| Kiểm tra điều kiện mượn của độc giả (FR-04-10) | `{ "eligible": false, "reasons": [{ "code": "MEMBER_HAS_OVERDUE_ITEMS", "message": "Độc giả đang có 2 lượt mượn quá hạn" }], "remainingLoans": 3 }` |
| Quét bản sách ở quầy (FR mục 4.8 bước 2) | `{ "eligible": false, "reasons": [{ "code": "COPY_NOT_ELIGIBLE", "message": "Bản sách đang được mượn, không cho mượn được" }] }` |
| Chuyển phiếu khi độc giả mới không đủ điều kiện (BR-05-19): chỉ cảnh báo | Phiếu mới và `"warnings": [{ "code": "…", "message": "…" }]` |

Kiểu dùng chung trong `packages/shared`: `CheckResult = { eligible: boolean; reasons: Reason[] }`, `Reason = { code: string; message: string }`; trường `warnings: Reason[]` thêm vào phản hồi khi có. Khi `eligible` là `true` thì `reasons` là mảng rỗng.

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
| 400 | `VALIDATION_FAILED` | Dữ liệu không qua schema (sai kiểu, thiếu trường, sai định dạng, ngoài giới hạn, kể cả `pageSize` hoặc `limit` > 100 và con trỏ hỏng); kèm `errors` (GEN-01, GEN-03) |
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
| 4xx khác | `REQUEST_REJECTED` | Lỗi 4xx do framework trả mà không thuộc các dòng trên |
| 500 | `INTERNAL_ERROR` | Lỗi không lường trước |

Mã nghiệp vụ của từng module định nghĩa trong `packages/shared/src/<module>/` khi hiện thực nghiệp vụ đó, kèm câu thông báo tiếng Việt.

**Ngoại lệ có chủ ý:** `GET /api/health` trả `{ "status", "database" }` với 200 hoặc 503 (overview mục 5.4), không theo định dạng lỗi, để công cụ theo dõi đọc được đơn giản.

## 7. Kiểm tra đầu vào

- Mọi body, tham số query và tham số đường dẫn được kiểm tra ở API bằng schema Zod trong `packages/shared` (GEN-01), qua pipe toàn cục (overview mục 5.4); sai thì trả 400 `VALIDATION_FAILED` kèm `errors`.
- Handler khai báo body, query và tham số đường dẫn bằng class tạo từ schema qua `createSchemaClass`; pipe đọc schema từ class đó. Thiếu class thì pipe báo lỗi ngay khi chạy, để không handler nào bỏ sót việc kiểm tra:

| Nhận gì | Tên class | Ví dụ |
|---|---|---|
| Body | `<Hành-động><Đối-tượng>Body` | `class CreateLoanBody extends createSchemaClass(createLoanSchema) {}` dùng trong `@Body() body: CreateLoanBody` |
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

## 11. Phía giao diện: bộ gọi HTTP dùng chung

Mọi lời gọi API của giao diện đi qua bộ gọi dùng chung trong `apps/web/src/lib/api/`, cả phía máy chủ Next.js (`*.server.ts`) và phía trình duyệt (`*.client.ts`) (overview mục 6.3, 6.5).

| Tình huống | Bộ gọi xử lý |
|---|---|
| 2xx | Kiểm tra nội dung bằng schema Zod của endpoint (A5). Khớp: trả dữ liệu có kiểu. **Không khớp** (ví dụ nginx trả trang HTML, hoặc API trả sai dạng): ném lỗi `UNEXPECTED_RESPONSE` và ghi log |
| 204 | Không đọc nội dung |
| 4xx, 5xx có `application/problem+json` | Ném `ApiError` có `status`, `code`, `detail`, `errors` |
| 4xx, 5xx không phải `application/problem+json` (ví dụ 502 từ nginx) | Ném `ApiError` với `code` `UNEXPECTED_RESPONSE` và câu thông báo chung |
| **401** | **Chuyển về `/login`** kèm đường dẫn hiện tại để quay lại sau khi đăng nhập (overview mục 6.6): phía máy chủ dùng `redirect()` của Next.js, phía trình duyệt chuyển trang. **Ngoại trừ** các lời gọi tới `/api/auth/*` (đăng nhập sai, kích hoạt…): lỗi được trả về cho màn hình hiển thị |
| Lỗi mạng | Ném `ApiError` với `code` `NETWORK_ERROR` và câu thông báo chung |

Cách màn hình dùng `ApiError`: lỗi có `errors` thì hiển thị cạnh từng trường; `VERSION_CONFLICT` thì đề nghị tải lại; 403 thì hiện trang không có quyền; 404 thì hiện trang không tìm thấy; các lỗi khác hiển thị `detail`.

`UNEXPECTED_RESPONSE` và `NETWORK_ERROR` chỉ do giao diện tạo, API không bao giờ trả.

Cuộn vô hạn: hook của màn hình giữ `nextCursor` của lần tải trước và gửi lại khi cần tải thêm; dừng khi `nextCursor` là `null`; đổi điều kiện lọc thì xóa danh sách và tải lại từ đầu (mục 3.1).

## 12. Hiện thực

| Phần | Nơi đặt | Issue |
|---|---|---|
| Schema và kiểu dùng chung: định dạng lỗi, mã lỗi chung, hai kiểu phân trang, `CheckResult` | `packages/shared/src/common/` | #15 |
| Mã hóa và giải mã con trỏ (keyset) | `apps/api/src/common/` | #15 (hàm dùng chung); từng endpoint khi hiện thực |
| Pipe kiểm tra đầu vào bằng Zod, exception filter chuyển mọi lỗi về định dạng mục 5 | `apps/api/src/common/` | #15 |
| Bộ gọi HTTP dùng chung của giao diện (mục 11) | `apps/web/src/lib/api/` | #15; các module giao diện dùng lại khi tích hợp màn hình với API |
| Xác thực, kiểm tra `Origin`, giới hạn đăng nhập sai | `auth`, `common` | Sprint 1 |
| `Idempotency-Key` | `common` (`IdempotencyService`) | Sprint 4 |
| Mã nghiệp vụ của từng module | `packages/shared/src/<module>/` | Khi hiện thực nghiệp vụ |

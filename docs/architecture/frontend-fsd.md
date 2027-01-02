# Kiến trúc `web` theo Feature-Sliced Design

Tài liệu này quy định code của `apps/web` đặt ở đâu, phần nào được import phần nào, và code chạy ở server hay trình duyệt. `api` không dùng tài liệu này.

Tên file và thư mục nằm trong [Quy tắc đặt tên](../naming-conventions.md#2-code-của-web). Ranh giới giữa `web` và `api` nằm trong [Kiến trúc monorepo](monorepo.md).

`web` được tạo ở [#5](https://github.com/BookDang/BookShelf/issues/5). Các tên `book`, `member`, `borrow-book` dưới đây chỉ là ví dụ.

Cột **Căn cứ** dùng hai loại:

- **Chính thức:** tài liệu của Feature-Sliced Design (FSD) hoặc Next.js quy định hoặc khuyên dùng
- **Dự án:** lựa chọn riêng của BookShelf

## 1. Cấu trúc

FSD chia code theo ba cấp:

- **Lớp (layer):** mức trách nhiệm, ví dụ `features`
- **Slice:** một chủ đề nghiệp vụ trong lớp, ví dụ `features/borrow-book`
- **Segment:** loại code trong slice, ví dụ `ui`, `model`, `api`

```text
apps/web/
├── app/                      Định tuyến của Next.js
│   └── books/[bookId]/page.tsx
└── src/
    ├── _app/                 Thiết lập chung của ứng dụng
    ├── _pages/
    │   └── book-detail/      Slice
    │       ├── ui/           Segment
    │       └── index.ts      Public API
    ├── features/
    ├── entities/
    └── shared/
```

| Lớp        | Chứa gì                                                       | Có slice |
| ---------- | ------------------------------------------------------------- | -------- |
| `_app`     | Layout chung, provider, style toàn cục                        | Không    |
| `_pages`   | Một trang hoàn chỉnh                                          | Có       |
| `features` | Việc người dùng làm được, dùng lại ở nhiều trang              | Có       |
| `entities` | Đối tượng nghiệp vụ                                           | Có       |
| `shared`   | Phần dùng chung không có nghiệp vụ, như nút bấm, cách gọi API | Không    |

- `_app` và `_pages` có dấu `_` để [không trùng thư mục của Next.js](https://fsd.how/docs/guides/tech/with-nextjs).
- Dự án không dùng lớp `widgets`, vì FSD [khuyên không dùng](https://fsd.how/docs/reference/layers#widget): lớp này dễ chồng lấn với `features`. Khối giao diện của một trang để trong `_pages`, khối dùng lại kèm thao tác của người dùng để trong `features`.

## 2. Quy tắc bắt buộc

Steiger là công cụ kiểm tra cấu trúc FSD, được cài ở #5. Trước đó, mọi quy tắc đều kiểm tra bằng review.

| #   | Quy tắc                                                       | Kiểm tra bằng                   | Căn cứ                                                                                                                                                  |
| --- | ------------------------------------------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Chỉ import từ lớp thấp hơn                                    | Steiger                         | [Chính thức](https://fsd.how/docs/reference/layers#import-rule-on-layers)                                                                               |
| 2   | `app/` của Next.js chỉ định tuyến                             | Review                          | [Chính thức](https://fsd.how/docs/guides/tech/with-nextjs#app-router)                                                                                   |
| 3   | Import slice khác qua `index.ts`, bằng `@/`                   | Steiger                         | [Chính thức](https://fsd.how/docs/reference/public-api)                                                                                                 |
| 4   | Import trong cùng slice bằng đường dẫn tương đối              | Steiger (`import-locality`)     | [Chính thức](https://fsd.how/docs/reference/public-api#circular-imports)                                                                                |
| 5   | `index.ts` liệt kê từng tên, không dùng `export *`            | Steiger (`no-wildcard-exports`) | [Chính thức](https://fsd.how/docs/reference/public-api#what-makes-a-good-public-api)                                                                    |
| 6   | Hai slice cùng lớp không import nhau                          | Steiger                         | Dự án. FSD [chỉ khuyên tránh](https://fsd.how/docs/guides/issues/cross-imports)                                                                         |
| 7   | Mặc định là Server Component, chỉ dùng `"use client"` khi cần | Review                          | [Chính thức](https://nextjs.org/docs/app/getting-started/server-and-client-components)                                                                  |
| 8   | Code chỉ dành cho server có `import "server-only"`            | Next.js lúc build, review       | Dự án. Next.js [hỗ trợ nhưng không bắt buộc](https://nextjs.org/docs/app/getting-started/server-and-client-components#preventing-environment-poisoning) |

`import-locality` và `no-wildcard-exports` chỉ có trong [bộ quy tắc `strict`](https://github.com/feature-sliced/steiger#rules) của Steiger.

### Hướng phụ thuộc (quy tắc 1)

```text
_app → _pages → features → entities → shared
```

Lớp bên trái được import mọi lớp bên phải, không có chiều ngược lại. Nhờ vậy, sửa một trang không làm hỏng `entities` hay `shared`.

Trong `_app` và `shared`, các segment được import lẫn nhau vì hai lớp này không có slice.

### Định tuyến (quy tắc 2)

File trong `app/` chỉ export lại trang từ `_pages`, không chứa giao diện hay logic.

```tsx
// ✅ Đúng: app/books/[bookId]/page.tsx
export { BookDetailPage as default } from "@/_pages/book-detail";

// ❌ Sai: viết giao diện ngay trong app/
export default function Page() {
  return <h1>Chi tiết sách</h1>;
}
```

### Import (quy tắc 3, 4 và 5)

`index.ts` là public API: những gì slice cho bên ngoài dùng. Phần còn lại có thể sửa mà không ảnh hưởng nơi khác.

```ts
// ✅ Đúng: entities/book/index.ts liệt kê từng tên
export { BookCard } from "./ui/book-card";

// ❌ Sai: để lộ mọi thứ bên trong
export * from "./ui/book-card";
```

```ts
// ✅ Đúng: slice khác, qua public API
import { BookCard } from "@/entities/book";

// ❌ Sai: đi thẳng vào bên trong slice khác
import { BookCard } from "@/entities/book/ui/book-card";
```

```ts
// Trong entities/book/ui/book-card.tsx

// ✅ Đúng: cùng slice, ghi đủ đường dẫn tới file
import type { Book } from "../model/book";

// ❌ Sai: import vòng, vì index.ts cũng import book-card
import type { Book } from "@/entities/book";
```

`web` được dùng `../` trong cùng slice. Không dùng `../` để sang slice hoặc lớp khác. `api` vẫn cấm `../` ở mọi nơi.

### Slice cùng lớp (quy tắc 6)

Khi hai slice cùng lớp cần nhau, chọn theo thứ tự:

1. Gộp thành một slice, nếu chúng luôn thay đổi cùng nhau.
2. Chuyển phần nghiệp vụ chung xuống `entities`.
3. Ghép chúng ở lớp trên, truyền component qua props.

```tsx
// ✅ Đúng: trang ghép hai phần
import { BorrowBookButton } from "@/features/borrow-book";
import { BookCard } from "@/entities/book";

export function BookDetailPage() {
  return <BookCard action={<BorrowBookButton />} />;
}

// ❌ Sai: features/borrow-book import features/reserve-book
import { ReserveBookButton } from "@/features/reserve-book";
```

### Server và Client Component (quy tắc 7 và 8)

- Cần `"use client"` khi dùng state, sự kiện, effect hoặc API của trình duyệt.
- Mọi thứ mà file có `"use client"` import đều được gửi tới trình duyệt. Vì vậy chỉ đặt ở phần nhỏ nhất cần tương tác, như một nút bấm, không đặt ở cả trang.
- Chỉ truyền cho Client Component những trường nó cần, vì [dữ liệu này nằm trong HTML](https://nextjs.org/docs/app/getting-started/server-and-client-components#passing-data-from-server-to-client-components) gửi tới trình duyệt.
- Code đọc giá trị bí mật hoặc gọi dịch vụ nội bộ phải có `import "server-only"`. Next.js báo lỗi build nếu Client Component import file này.

```tsx
// ✅ Đúng: chỉ nút bấm chạy ở trình duyệt, và chỉ nhận bookId
<BorrowBookButton bookId={book.id} />

// ❌ Sai: gửi cả đối tượng tới trình duyệt
<BorrowBookButton book={book} />
```

## 3. Khuyến nghị

| Khuyến nghị                                         | Lý do                                        | Căn cứ                                                                                   |
| --------------------------------------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Chỉ tạo lớp và slice khi có code dùng đến           | Tránh thư mục trống và chia nhỏ quá sớm      | [Chính thức](https://fsd.how/docs/reference/layers)                                      |
| Để code trong `_pages` đến khi có trang thứ hai cần | Không phải việc gì cũng cần thành `features` | [Chính thức](https://fsd.how/docs/reference/layers#features)                             |
| Mỗi component trong `shared/ui` có `index.ts` riêng | Trang chỉ tải component nó dùng              | [Chính thức](https://fsd.how/docs/reference/public-api#large-bundles)                    |
| Chỉ thêm `index.server.ts` khi gặp lỗi build        | Một public API dễ theo dõi hơn hai           | [Chính thức](https://fsd.how/docs/guides/tech/with-nextjs#server-and-client-public-apis) |

`index.server.ts` cần khi một slice có cả code cho server và cho trình duyệt, khiến Client Component kéo theo code server qua `index.ts`.

## 4. Ngoại lệ

- **`entities` tham chiếu nhau:** được dùng [`@x`](https://fsd.how/docs/reference/public-api#public-api-for-cross-imports) khi đối tượng này thật sự chứa đối tượng kia và không thể gộp. Đây là cách cuối cùng, phải ghi lý do trong pull request. Ví dụ `entities/book/@x/loan.ts` chỉ dành cho `entities/loan`.
- **File đặc biệt của Next.js:** đặt đúng nơi [Next.js yêu cầu](https://nextjs.org/docs/app/getting-started/project-structure), kể cả khi không khớp cấu trúc FSD.

Ngoại lệ khác phải ghi vào tài liệu này kèm lý do, trong cùng pull request.

## 5. Việc để lại cho giai đoạn sau

| Việc                                                                          | Thời điểm                                            |
| ----------------------------------------------------------------------------- | ---------------------------------------------------- |
| Cài Steiger với bộ quy tắc `strict`, chạy trong CI                            | [#5](https://github.com/BookDang/BookShelf/issues/5) |
| Cho phép `../` ở `web` trong `eslint.config.mjs`, giữ nguyên lệnh cấm ở `api` | [#5](https://github.com/BookDang/BookShelf/issues/5) |
| Chọn cách `web` gọi `api` và lưu tạm dữ liệu                                  | Khi `web` bắt đầu gọi `api`                          |

Steiger [đang ở giai đoạn beta](https://github.com/feature-sliced/steiger) và dự án chưa chạy thử. Khi cài, cần thử một trường hợp sai cho từng quy tắc ở mục 2. Quy tắc nào Steiger không bắt được thì sửa lại cột **Kiểm tra bằng**.

## Tài liệu chính thức

- [FSD: Layers](https://fsd.how/docs/reference/layers)
- [FSD: Public API](https://fsd.how/docs/reference/public-api)
- [FSD: Cross-imports](https://fsd.how/docs/guides/issues/cross-imports)
- [FSD: Usage with Next.js](https://fsd.how/docs/guides/tech/with-nextjs)
- [Next.js: Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components)
- [Steiger](https://github.com/feature-sliced/steiger)

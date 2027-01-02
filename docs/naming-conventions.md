# Quy tắc đặt tên

Tài liệu này quy định cách đặt tên trong code, database, API và Docker của BookShelf. Tên nhánh và commit nằm trong [CONTRIBUTING.md](../CONTRIBUTING.md). Vị trí của code trong repo nằm trong [Kiến trúc monorepo](architecture/monorepo.md).

Các tên `books`, `loans`, `members` dưới đây chỉ là ví dụ, không phải thiết kế database.

## Quy tắc chung

| Đối tượng               | Quy tắc                                                                                      | Đúng                      | Sai                        |
| ----------------------- | -------------------------------------------------------------------------------------------- | ------------------------- | -------------------------- |
| Ngôn ngữ của tên        | Tiếng Anh                                                                                    | `borrowBook`              | `muonSach`                 |
| Viết tắt                | Chỉ từ quen thuộc như `id`, `url`, `dto`                                                     | `memberId`                | `mbrId`                    |
| Tên do công cụ bắt buộc | Theo công cụ, ví dụ [Next.js](https://nextjs.org/docs/app/getting-started/project-structure) | `app/books/page.tsx`      | `app/books/books-page.tsx` |
| Import từ thư mục khác  | Dùng `@/` tính từ `src/`, trừ trong cùng slice của `web`                                     | `@/config/environment.js` | `../config/environment.js` |

File cùng thư mục hoặc trong thư mục con vẫn import bằng `./`. Dùng `@/` để khi chuyển file sang chỗ khác không phải sửa lại đường dẫn.

- **`api`:** không dùng `../`. ESLint báo lỗi nếu vi phạm.
- **`web`:** trong cùng slice thì dùng đường dẫn tương đối, kể cả `../`. Sang slice hoặc lớp khác thì dùng `@/`. Lý do và ví dụ nằm trong [Kiến trúc `web`](architecture/frontend-fsd.md#import-quy-tắc-3-4-và-5).

ESLint hiện cấm `../` ở mọi nơi, sẽ được sửa cho `web` ở [#5](https://github.com/BookDang/BookShelf/issues/5).

Chú thích trong code dùng tiếng Việt.

## 1. Code của `api`

| Đối tượng                | Quy tắc                               | Đúng                   | Sai                   |
| ------------------------ | ------------------------------------- | ---------------------- | --------------------- |
| Thư mục, file            | `kebab-case`                          | `borrow-book/`         | `borrowBook/`         |
| File có vai trò NestJS   | `<tên>.<vai trò>.ts`                  | `health.controller.ts` | `HealthController.ts` |
| Thư mục module nghiệp vụ | Danh từ số nhiều                      | `modules/books/`       | `modules/book/`       |
| Class, type, interface   | `PascalCase`, không có tiền tố `I`    | `BookRepository`       | `IBookRepository`     |
| Class có vai trò NestJS  | Tên kèm vai trò                       | `HealthController`     | `Health`              |
| Biến, hàm                | `camelCase`, hàm bắt đầu bằng động từ | `findBookById`         | `book_by_id`          |
| Giá trị đúng/sai         | Bắt đầu bằng `is`, `has`, `can`       | `isAvailable`          | `available`           |
| Hằng số cố định          | `UPPER_SNAKE_CASE`                    | `TIMEOUT_MS`           | `timeoutMs`           |

Tên theo lớp của Clean Architecture:

| Lớp              | Đối tượng            | Đúng                                                  | Sai                                    |
| ---------------- | -------------------- | ----------------------------------------------------- | -------------------------------------- |
| `domain`         | Đối tượng nghiệp vụ  | `book.ts`, `Book`                                     | `book.entity.ts`, `BookEntity`         |
| `application`    | Use case             | `borrow-book.use-case.ts`, `BorrowBookUseCase`        | `book.service.ts`, `BookService`       |
| `application`    | Interface repository | `book.repository.ts`, `BookRepository`                | `typeorm-book.repository.ts`           |
| `infrastructure` | Bảng TypeORM         | `book.orm-entity.ts`, `BookOrmEntity`                 | `book.ts`, `Book`                      |
| `infrastructure` | Repository thật      | `typeorm-book.repository.ts`, `TypeOrmBookRepository` | `book.repository.ts`, `BookRepository` |
| `presentation`   | Controller           | `books.controller.ts`, `BooksController`              | `book-api.ts`, `BookApi`               |
| `presentation`   | Dữ liệu vào, ra      | `borrow-book.dto.ts`, `BorrowBookDto`                 | `borrow-book.ts`, `BorrowBook`         |

`Book` là đối tượng nghiệp vụ, `BookOrmEntity` là bảng trong database. Hai tên cố ý khác nhau để không import nhầm.

## 2. Code của `web`

`web` theo [Feature-Sliced Design](https://fsd.how/docs/guides/tech/with-nextjs). Lớp nào được import lớp nào nằm trong [Kiến trúc `web`](architecture/frontend-fsd.md).

| Lớp        | Chứa gì                             | Cách đặt tên       | Đúng           | Sai                 |
| ---------- | ----------------------------------- | ------------------ | -------------- | ------------------- |
| `_pages`   | Một trang hoàn chỉnh                | Tên trang          | `book-detail/` | `BookDetailPage/`   |
| `features` | Việc người dùng làm được            | Động từ và danh từ | `borrow-book/` | `book/`             |
| `entities` | Đối tượng nghiệp vụ                 | Danh từ số ít      | `book/`        | `books/`            |
| `shared`   | Phần dùng chung, không có nghiệp vụ | Theo công dụng     | `ui/`, `api/`  | `common/`, `utils/` |

| Đối tượng                | Quy tắc                                   | Đúng              | Sai                               |
| ------------------------ | ----------------------------------------- | ----------------- | --------------------------------- |
| Thư mục con của mỗi phần | `ui`, `model`, `api`, `lib` hoặc `config` | `ui/`, `model/`   | `components/`, `hooks/`, `types/` |
| File                     | `kebab-case`                              | `book-card.tsx`   | `BookCard.tsx`                    |
| Component                | `PascalCase`                              | `BookCard`        | `bookCard`                        |
| Component trang          | Thêm `Page`                               | `BookDetailPage`  | `BookDetail`                      |
| Kiểu của props           | Tên component và `Props`                  | `BookCardProps`   | `Props`                           |
| Hook                     | Bắt đầu bằng `use`                        | `useBorrowBook`   | `borrowBookHook`                  |
| Props nhận hàm           | Bắt đầu bằng `on`                         | `onBorrow`        | `borrowClick`                     |
| Hàm xử lý sự kiện        | Bắt đầu bằng `handle`                     | `handleBorrow`    | `borrowClick`                     |
| Import từ phần khác      | Qua `index.ts` của phần đó                | `@/entities/book` | `@/entities/book/ui/book-card`    |
| Địa chỉ trang            | `kebab-case`, số nhiều                    | `/books/[bookId]` | `/Book/[id]`                      |

Riêng `_app` và `shared` [được đặt tên thư mục con khác](https://fsd.how/docs/reference/slices-segments), miễn là tên nói rõ công dụng, ví dụ `_app/api-routes/`.

File dùng `kebab-case` vì Windows không phân biệt chữ hoa chữ thường còn Linux thì có. Import sai chữ hoa có thể chạy trên Windows nhưng lỗi trong Docker.

## 3. Database

| Đối tượng          | Quy tắc                          | Đúng                            | Sai                             |
| ------------------ | -------------------------------- | ------------------------------- | ------------------------------- |
| Bảng               | `snake_case`, số nhiều           | `book_copies`                   | `BookCopy`, `tblBook`           |
| Cột                | `snake_case`, không lặp tên bảng | `title`                         | `book_title` trong bảng `books` |
| Khóa chính         | `id`                             | `id`                            | `book_id` trong bảng `books`    |
| Khóa ngoại         | Đối tượng số ít và `_id`         | `member_id`                     | `members_id`                    |
| Thời điểm          | Động từ quá khứ và `_at`         | `borrowed_at`                   | `borrow_time`                   |
| Ngày, không có giờ | Kết thúc bằng `_on`              | `due_on`                        | `due`                           |
| Đúng/sai           | Bắt đầu bằng `is_`, `has_`       | `is_active`                     | `active`                        |
| Số lượng           | Kết thúc bằng `_count`           | `copy_count`                    | `copies`                        |
| File migration     | `<thời điểm>-<việc làm>.ts`      | `1767225600000-create-books.ts` | `update.ts`                     |
| User               | `bookshelf_<vai trò>`            | `bookshelf_api`                 | `admin`                         |

Ràng buộc và index có tên `<bảng>_<cột>_<loại>`, giống tên Postgres tự đặt. Khóa chính không có tên cột.

| Loại        | Đúng                     | Sai           |
| ----------- | ------------------------ | ------------- |
| Khóa chính  | `books_pkey`             | `pk1`         |
| Khóa ngoại  | `loans_member_id_fkey`   | `fk_member`   |
| Không trùng | `books_isbn_key`         | `unique_isbn` |
| Điều kiện   | `books_copy_count_check` | `check1`      |
| Index       | `loans_due_on_idx`       | `index_due`   |

- Dùng `snake_case` vì Postgres đổi tên không có dấu ngoặc kép [thành chữ thường](https://www.postgresql.org/docs/18/sql-syntax-lexical.html).
- TypeORM không tự theo các tên này. Cấu hình cách đặt tên một lần cho cả dự án, không ghi lại ở từng bảng.
- Migration đã chạy trên production thì không sửa lại, mà viết migration mới.

## 4. API

| Đối tượng          | Quy tắc                        | Đúng                             | Sai                           |
| ------------------ | ------------------------------ | -------------------------------- | ----------------------------- |
| Tài nguyên         | Danh từ số nhiều, `kebab-case` | `/api/book-copies`               | `/api/getBooks`               |
| Một mục            | Thêm mã của mục                | `/api/books/:bookId`             | `/api/books?id=1`             |
| Mục con            | Tối đa một cấp lồng nhau       | `/api/members/:memberId/loans`   | `/api/members/1/loans/2/book` |
| Hành động đặc biệt | `POST`, động từ ở cuối         | `POST /api/loans/:loanId/return` | `GET /api/returnBook`         |
| Tham số lọc        | `camelCase`                    | `?memberId=1`                    | `?member_id=1`                |
| Trường JSON        | `camelCase`                    | `borrowedAt`                     | `borrowed_at`                 |
| Thời điểm          | ISO 8601, giờ UTC              | `"2027-01-01T08:30:00Z"`         | `"01/01/2027 15:30"`          |
| Ngày, không có giờ | `YYYY-MM-DD`                   | `"2027-01-15"`                   | `"15/01/2027"`                |
| Mã lỗi nghiệp vụ   | `UPPER_SNAKE_CASE`             | `"BOOK_NOT_AVAILABLE"`           | `"Hết sách"`                  |

Việc làm thể hiện bằng phương thức HTTP:

| Phương thức | Ý nghĩa                          | Ví dụ                       |
| ----------- | -------------------------------- | --------------------------- |
| `GET`       | Xem, không thay đổi dữ liệu      | `GET /api/books`            |
| `POST`      | Tạo mới hoặc thực hiện hành động | `POST /api/loans`           |
| `PATCH`     | Sửa một phần                     | `PATCH /api/books/:bookId`  |
| `DELETE`    | Xóa                              | `DELETE /api/books/:bookId` |

- Chưa đưa phiên bản vào đường dẫn, vì chỉ có `web` gọi API. Xem lại khi có ứng dụng khác gọi vào.
- `/api/health/live` và `/api/health/ready` là ngoại lệ, vì chúng phục vụ vận hành.

## 5. Biến môi trường và Docker

| Đối tượng            | Quy tắc                                                | Đúng                         | Sai                        |
| -------------------- | ------------------------------------------------------ | ---------------------------- | -------------------------- |
| Biến môi trường      | `UPPER_SNAKE_CASE`, bắt đầu bằng nhóm                  | `DB_HOST`                    | `dbHost`, `HOST2`          |
| Giá trị bí mật       | Kết thúc bằng `_PASSWORD`, `_SECRET`, `_TOKEN`, `_KEY` | `DB_PASSWORD`                | `DB_LOGIN`                 |
| Giá trị có đơn vị    | Ghi đơn vị ở cuối                                      | `DB_TIMEOUT_MS`              | `DB_TIMEOUT`               |
| Bật/tắt              | Kết thúc bằng `_ENABLED`                               | `EMAIL_ENABLED`              | `USE_EMAIL`                |
| Biến cho trình duyệt | Bắt đầu bằng `NEXT_PUBLIC_`                            | `NEXT_PUBLIC_SITE_NAME`      | `NEXT_PUBLIC_API_SECRET`   |
| Service              | Một từ, theo vai trò hoặc tên phần mềm                 | `api`, `postgres`            | `bookshelf-api-service`    |
| Volume               | `<service>-<nội dung>`                                 | `postgres-data`              | `data1`                    |
| Dockerfile           | `.docker/<service>.Dockerfile`                         | `.docker/api.Dockerfile`     | `Dockerfile2`              |
| Cấu hình của service | `.docker/<service>/`                                   | `.docker/nginx/default.conf` | `nginx.conf` ở thư mục gốc |
| Container            | Để Compose tự đặt                                      | `bookshelf-api-1`            | Khai báo `container_name`  |

- ⚠️ Biến `NEXT_PUBLIC_` [nằm trong code gửi tới trình duyệt](https://nextjs.org/docs/app/guides/environment-variables) và bị cố định lúc build. Không đặt giá trị bí mật vào đó, và chỉ dùng cho giá trị giống nhau ở mọi môi trường.
- Khai báo `container_name` khiến Compose [không chạy được nhiều hơn một container](https://docs.docker.com/reference/compose-file/services/) cho service đó.

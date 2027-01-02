# Kiến trúc monorepo

Tài liệu này quy định code nằm ở đâu trong repo và các workspace được dùng code của nhau thế nào. Workspace là một thư mục có `package.json` riêng, được khai báo trong [pnpm-workspace.yaml](../../pnpm-workspace.yaml).

Cách đặt tên nằm trong [Quy tắc đặt tên](../naming-conventions.md). Cấu trúc bên trong từng app không thuộc tài liệu này.

Cột **Căn cứ** trong các bảng dùng ba loại:

- **Chính thức:** tài liệu của công cụ quy định hoặc mô tả như vậy
- **Thông lệ:** nhiều dự án làm theo, công cụ không bắt buộc
- **Dự án:** lựa chọn riêng của BookShelf

## 1. Cấu trúc

| Vị trí      | Chứa gì                                    | Hiện có     |
| ----------- | ------------------------------------------ | ----------- |
| `apps/`     | Ứng dụng chạy được, mỗi app có image riêng | `api`       |
| `packages/` | Code dùng chung, không tự chạy             | Chưa có     |
| Thư mục gốc | Công cụ và cấu hình cho cả repo, tài liệu  | ESLint, ... |
| `.docker/`  | Dockerfile và cấu hình của từng service    | `api`       |

`web` được thêm ở [#5](https://github.com/BookDang/BookShelf/issues/5).

## 2. Quy tắc bắt buộc

| #   | Quy tắc                                                           | Kiểm tra bằng          | Căn cứ                                                                                                          |
| --- | ----------------------------------------------------------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------- |
| 1   | Ứng dụng nằm trong `apps/`, code dùng chung nằm trong `packages/` | Review                 | Thông lệ, [Turborepo khuyên dùng](https://turborepo.com/docs/crafting-your-repository/structuring-a-repository) |
| 2   | App không import code của app khác                                | ESLint, pnpm và review | Dự án                                                                                                           |
| 3   | `packages/` không phụ thuộc `apps/`                               | Review                 | Dự án                                                                                                           |
| 4   | Khai báo package nội bộ bằng `workspace:*`                        | Review                 | Dự án, dùng [tính năng của pnpm](https://pnpm.io/11.x/workspaces#workspace-protocol-workspace)                  |
| 5   | Các workspace không phụ thuộc vòng lặp                            | `pnpm install`         | Dự án, dùng [`disallowWorkspaceCycles`](https://pnpm.io/11.x/workspaces#disallowworkspacecycles)                |
| 6   | Workspace dùng thư viện nào thì tự khai báo thư viện đó           | Review                 | Dự án                                                                                                           |
| 7   | Mỗi app tự đọc và kiểm tra biến môi trường của mình               | Review                 | Dự án                                                                                                           |

### Ranh giới giữa các app (quy tắc 2 và 3)

`web` lấy dữ liệu từ `api` qua HTTP, không import code của `api`. Nhờ vậy mỗi app build, kiểm tra và triển khai được riêng, và code chỉ dành cho server không lọt vào trình duyệt.

```ts
// ✅ Đúng: gọi qua HTTP
const response = await fetch(`${apiUrl}/api/books`);

// ❌ Sai: web import code của api
import { Book } from "../../../api/src/modules/books/domain/book.js";
```

Công cụ chỉ chặn được một phần:

- ESLint báo lỗi khi import bằng `../`.
- pnpm chỉ liên kết những package đã khai báo, nên import một app chưa khai báo sẽ báo không tìm thấy.
- Nếu app khai báo app khác trong `package.json` thì không công cụ nào báo lỗi, phải phát hiện khi review.

### Package nội bộ (quy tắc 4)

Với `workspace:*`, pnpm chỉ lấy package trong repo. Nếu không tìm thấy, pnpm báo lỗi thay vì tải một gói trùng tên trên npm.

```jsonc
// ✅ Đúng
"@bookshelf/contracts": "workspace:*"

// ❌ Sai: có thể tải gói cùng tên từ npm
"@bookshelf/contracts": "^1.0.0"
```

`contracts` chỉ là ví dụ, dự án chưa có package này.

### Phụ thuộc vòng lặp (quy tắc 5)

Khi `a` cần `b` và `b` cần `a`, pnpm [không đảm bảo thứ tự build](https://pnpm.io/11.x/workspaces#troubleshooting). Cách sửa là chuyển phần cả hai cùng cần sang package thứ ba.

Chỉ `pnpm install` cho cả repo mới báo lỗi. Lệnh có `--filter`, như trong `api.Dockerfile`, không kiểm tra vòng lặp. Job "Chất lượng code" cài cả repo nên vẫn chặn được trước khi merge.

### Thư viện (quy tắc 6)

- Thư viện chạy trong app khai báo ở `package.json` của app đó, kể cả khi app khác đã có.
- `package.json` ở thư mục gốc chỉ chứa công cụ dùng cho cả repo, như ESLint, Prettier và commitlint.

```bash
# ✅ Đúng: chỉ thêm vào api
pnpm --filter api add <thư viện>

# ❌ Sai: thêm thư viện của api vào thư mục gốc
pnpm add -w <thư viện>
```

### Biến môi trường (quy tắc 7)

- App đọc và kiểm tra biến ở một nơi lúc khởi động, như [environment.ts](../../apps/api/src/config/environment.ts) của `api`.
- Code trong `packages/` không đọc `process.env` mà nhận giá trị qua tham số, để app biết rõ mình cần những biến nào.
- Trong `compose.yaml`, mỗi service chỉ nhận biến nó cần. `web` không nhận các biến `DB_*`, vì chỉ `api` kết nối database.

```ts
// ✅ Đúng: package nhận giá trị từ app
export function createApiClient(baseUrl: string) {}

// ❌ Sai: package tự đọc biến môi trường
const baseUrl = process.env.API_URL;
```

## 3. Khuyến nghị

| Khuyến nghị                                                     | Lý do                                                       | Căn cứ                                                |
| --------------------------------------------------------------- | ----------------------------------------------------------- | ----------------------------------------------------- |
| Chỉ tạo package khi có từ hai workspace dùng cùng một phần code | Mỗi package thêm việc cấu hình, build và sửa Dockerfile     | Dự án                                                 |
| Đặt tên package là `@bookshelf/<tên>`                           | Phân biệt với gói trên npm                                  | Thông lệ                                              |
| Khai báo phiên bản thư viện dùng ở nhiều workspace bằng catalog | Các workspace dùng cùng phiên bản, nâng cấp chỉ sửa một chỗ | [pnpm](https://pnpm.io/11.x/catalogs), không bắt buộc |

Hai đoạn code giống nhau chưa chắc cần gộp. Nếu chúng thay đổi vì lý do khác nhau thì nên giữ riêng.

## 4. Ngoại lệ

- File cấu hình ở thư mục gốc, như `eslint.config.mjs`, áp dụng cho mọi workspace.
- Công cụ vừa dùng cho cả repo vừa dùng trong app thì khai báo ở cả hai nơi, ví dụ `typescript`.

Ngoại lệ khác phải ghi vào tài liệu này kèm lý do, trong cùng pull request.

## 5. Khi thêm workspace

- **App mới:** tạo trong `apps/`, thêm Dockerfile trong `.docker/` và service trong `compose.yaml`.
- **Package đầu tiên:** thêm `packages/*` vào `pnpm-workspace.yaml`.
- **App dùng package nội bộ:** Dockerfile của app phải chép thêm `package.json` và code của package đó.

## 6. Việc để lại cho giai đoạn sau

| Việc                                                       | Thời điểm                                                                          |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Khai báo `typescript` bằng catalog                         | [#5](https://github.com/BookDang/BookShelf/issues/5), khi có workspace thứ ba dùng |
| ESLint kiểm tra cả file `.tsx`                             | [#5](https://github.com/BookDang/BookShelf/issues/5)                               |
| Tự động chặn `packages/` phụ thuộc `apps/`                 | Khi tạo package đầu tiên                                                           |
| Chọn cách chia sẻ kiểu dữ liệu của API giữa `api` và `web` | Khi `web` bắt đầu gọi `api`                                                        |

## Tài liệu chính thức

- [pnpm 11: Workspace](https://pnpm.io/11.x/workspaces)
- [pnpm 11: Catalogs](https://pnpm.io/11.x/catalogs)
- [Turborepo: Structuring a repository](https://turborepo.com/docs/crafting-your-repository/structuring-a-repository) (tham khảo cấu trúc, dự án không dùng Turborepo)

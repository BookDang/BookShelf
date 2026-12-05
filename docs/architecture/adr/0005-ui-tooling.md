# ADR-0005: Công cụ giao diện: React Aria Components, CSS Modules, React Hook Form, Storybook

- **Trạng thái:** Đã chấp nhận
- **Ngày:** 05/12/2026
- **Issue:** #57 (sub-issue của #19)

## Bối cảnh

[Overview](../overview.md) mục 6.4 và 6.7 để lại ba lựa chọn cho #19: thư viện component làm nền cho atoms, thư viện form, công cụ thư viện mẫu. Cách viết style cũng chưa chốt. Các ràng buộc:

- **Khả năng tiếp cận:** thao tác được hoàn toàn bằng bàn phím (NFR-07-02, NFR-08-02), nhất là ở quầy mượn trả; trường nhập có nhãn; tương phản tối thiểu 4,5:1; trạng thái không chỉ dùng màu (NFR-08).
- **Style nền tập trung** trong `styles/`, áp dụng qua atoms; không đặt giá trị màu, cỡ chữ rời rạc trong component (overview mục 6.4, quy tắc 6).
- **Form dùng cùng schema Zod với API** trong `packages/shared` (nguyên tắc P6); lỗi từ API hiện cạnh đúng trường qua `presentError` ([quy ước API](../api-conventions.md) mục 11.5).
- **Xem component theo từng cấp Atomic Design** với các biến thể nội dung: bình thường, lỗi, nội dung dài (overview mục 6.4, quy tắc 7).
- Next.js 16 (App Router, Server Component), React 19, Zod 4; một người phát triển, nên càng ít thứ phải tự viết và bảo trì càng tốt.

## Quyết định

| Việc | Chọn | Phiên bản (05/12/2026) |
|---|---|---|
| Thư viện component nền cho atoms | `react-aria-components` | 1.x (1.23.0) |
| Cách viết style | CSS Modules (`*.module.css`) dùng biến CSS định nghĩa trong `styles/` | Có sẵn trong Next.js |
| Thư viện form | `react-hook-form` và `@hookform/resolvers` (Zod) | 7.x (7.92.0), 7.x (7.0.10) |
| Thư viện mẫu | Storybook (`@storybook/nextjs-vite`) và `@storybook/addon-a11y` | 11.x (11.0.2) |
| Kiểm thử component | Vitest, `@testing-library/react`, `happy-dom` | 16.x, 21.x |

### 1. Atoms bọc React Aria Components

- Mỗi atom có tương tác (`Button`, `Input`, `Select`…) bọc component tương ứng của React Aria Components và áp style nền. Atom không tương tác (`Heading`, `Badge`, `Spinner`) viết bằng HTML thường.
- React Aria lo hành vi: bàn phím, focus, vai trò ARIA, liên kết nhãn với ô nhập, thông báo lỗi cho trình đọc màn hình. Atom chỉ lo hình thức.
- Màn hình và module **không import thẳng** `react-aria-components`; luôn đi qua atoms, molecules, organisms trong `components/`. Đổi thư viện về sau chỉ phải sửa `components/`. Luật ESLint chặn import `react-aria-components` ở ngoài `components/` và `lib/react-aria/`.
- `lib/react-aria/ReactAriaProvider` bọc toàn ứng dụng trong `app/layout.tsx`: `I18nProvider` với `vi-VN` (định dạng số, ngày của React Aria; cùng ngôn ngữ ở máy chủ và trình duyệt nên hydrate ổn định) và `RouterProvider` dùng `router.push` của Next.js, để atom `Link` và dòng bảng điều hướng mà không tải lại trang.

### 2. Style: biến CSS trong `styles/`, CSS Modules trong component

- `styles/tokens.css` khai báo toàn bộ giá trị nền dưới dạng biến CSS: màu theo vai trò (`--color-text`, `--color-surface`, `--color-primary`, `--color-danger`…), kiểu chữ, khoảng cách, bo góc, độ rộng tối thiểu của bố cục. `styles/globals.css` đặt style chung cho trang và được nạp ở `app/layout.tsx`.
- Component viết style trong `<Component>.module.css` cạnh component và **chỉ dùng biến** từ `tokens.css`, không viết mã màu hay cỡ chữ trực tiếp.
- Mỗi cặp màu chữ và màu nền được dùng cùng nhau được liệt kê trong kiểm thử tự động; kiểm thử đọc `tokens.css` và tính tỉ lệ tương phản theo WCAG 2.2, yêu cầu tối thiểu 4,5:1 (NFR-08-03).

### 3. Form: React Hook Form với schema Zod dùng chung

- Form dùng `useForm({ resolver: sharedSchemaResolver(schema) })` (`lib/forms/`) với schema trong `packages/shared`. Resolver đọc lỗi của Zod qua `toFieldErrors`, đúng hàm API dùng cho `errors[]`, nên kiểm tra ở trình duyệt và ở API cùng một quy tắc và cùng câu tiếng Việt (`zodResolver` có sẵn sẽ hiện câu tiếng Anh của Zod).
- Khi API trả lỗi, hook của form gọi `presentError` rồi `setError` cho từng trường trong `fieldErrors`; câu chung hiện phía trên form.
- Molecule `FormField` nhận nhãn, ô nhập và thông báo lỗi, không biết form đến từ thư viện nào.

### 4. Storybook là thư viện mẫu

- Story đặt cạnh component (`Button.stories.tsx`), nhóm theo cấp: `Atoms/`, `Molecules/`, `Organisms/`, `Templates/`.
- Mỗi component có ít nhất các story: bình thường, lỗi (nếu có trạng thái lỗi), nội dung dài.
- `@storybook/addon-a11y` chạy axe trên từng story và báo lỗi tương phản, thiếu nhãn, sai vai trò ARIA.
- CI cũng chạy axe trên mọi story, kể cả story của module (`src/stories-a11y.test.ts`, Vitest trên `happy-dom`): story có lỗi khả năng tiếp cận làm CI đỏ. Riêng tương phản màu cần bố cục của trình duyệt thật nên do `styles/tokens.test.ts` kiểm tra.
- Chạy bằng `pnpm --filter @bookshelf/web storybook`; không triển khai Storybook lên VPS.

### 5. Kiểm thử component

- Kiểm thử hành vi (bàn phím, gọi callback, hiện lỗi) bằng `@testing-library/react` trên `happy-dom`. Tệp `*.test.tsx` khai báo môi trường ở dòng đầu: `// @vitest-environment happy-dom`. Kiểm thử của `lib/` và `features/*/api` vẫn chạy trên Node.
- `happy-dom` 21 có lỗi `document instanceof Document` trả về `false`, làm React Aria tưởng focus không nằm trong hộp thoại hay danh sách; `vitest.setup.ts` vá đúng phép kiểm tra này. Bỏ bản vá khi `happy-dom` sửa lỗi.

## Lý do

- **React Aria Components** đặt khả năng tiếp cận lên đầu và được kiểm thử với nhiều trình đọc màn hình; bàn phím của `Select`, hộp thoại, bảng đều có sẵn, đúng nhu cầu quầy mượn trả. Thư viện không kèm style nên style nền của dự án là nguồn duy nhất.
- **CSS Modules và biến CSS** không thêm thư viện hay bước build, chạy được với Server Component, và đặt mọi giá trị nền vào một tệp mà kiểm thử tương phản đọc trực tiếp.
- **React Hook Form** nhận schema Zod 4 qua resolver chính thức, ít render lại với form dài (đăng ký độc giả, nhập đầu sách), và có `setError` để gắn lỗi của API vào trường.
- **Storybook** là công cụ phổ biến nhất cho thư viện mẫu, có bản riêng cho Next.js và Vite, và addon a11y kiểm tra đúng các yêu cầu NFR-08.

## Hệ quả

**Tích cực:**

- Atoms có hành vi bàn phím và ARIA đúng ngay từ đầu; module nghiệp vụ không phải tự lo.
- Màu và cỡ chữ đổi ở một tệp; tương phản được kiểm tra trong CI.
- Form và API dùng cùng quy tắc kiểm tra.

**Tiêu cực và rủi ro:**

| Rủi ro | Cách giảm |
|---|---|
| Component của React Aria là Client Component, làm tăng JavaScript gửi xuống trình duyệt | Atom không tương tác viết bằng HTML thường; trang vẫn là Server Component, chỉ phần có tương tác chạy ở trình duyệt |
| CSS Modules không chặn được việc viết mã màu trực tiếp | Quy tắc trong ADR này và mục review của CONTRIBUTING; có thể thêm Stylelint về sau nếu vi phạm lặp lại |
| React Aria chưa có bản dịch tiếng Việt: vài nhãn ẩn chỉ dành cho trình đọc màn hình (ví dụ nút đóng ẩn của danh sách chọn) được đọc bằng tiếng Anh | Mọi chữ hiển thị trên màn hình do component của dự án truyền vào bằng tiếng Việt; tránh dùng component của React Aria tự sinh chữ hiển thị; dùng bản dịch tiếng Việt khi React Aria bổ sung |
| Thông báo nổi dùng `UNSTABLE_Toast` của React Aria: API có thể đổi ở bản phụ | Chỉ organism `Toaster` dùng; cập nhật React Aria thì chạy lại kiểm thử của `Toaster` và sửa trong một tệp |
| Storybook có nhiều thư viện phụ thuộc, có thể chậm cập nhật theo Next.js | Chỉ là công cụ phát triển, không vào bản chạy thật; nếu không theo kịp có thể tạm bỏ mà không ảnh hưởng ứng dụng |

## Phương án đã cân nhắc

| Phương án | Lý do không chọn |
|---|---|
| Radix UI (kèm shadcn/ui) | Khả năng tiếp cận tốt nhưng shadcn/ui gắn với Tailwind CSS; React Aria có sẵn nhiều component hơn cho nhu cầu dự án (bảng có chọn dòng, ô chọn ngày theo ngôn ngữ) |
| MUI, Ant Design | Kèm sẵn hệ thống thiết kế và style riêng, khó áp style nền của dự án; nặng hơn nhiều |
| Tailwind CSS | Thêm một công cụ build và một cách viết riêng; giá trị nền vẫn phải khai báo lại trong cấu hình. CSS Modules với biến CSS đủ cho quy mô dự án |
| Formik, TanStack Form | Formik ít được cập nhật; TanStack Form mới, ít tài liệu hơn cho việc gắn lỗi từ API |
| Ladle, Histoire | Nhẹ hơn Storybook nhưng thiếu addon kiểm tra khả năng tiếp cận tương đương |

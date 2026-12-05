import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";

import { CLIENT_ERROR_CODE } from "@bookshelf/shared";

import { Button } from "@/components/atoms/Button";
import { Select } from "@/components/atoms/Select";
import { FormField } from "@/components/molecules/FormField";
import { Pagination } from "@/components/molecules/Pagination";
import { DataTable, type DataTableColumn } from "@/components/organisms/DataTable";
import { EmptyState } from "@/components/organisms/EmptyState";
import { ErrorState } from "@/components/organisms/ErrorState";
import { ApiError } from "@/lib/api";

import { ListPageTemplate } from "./ListPageTemplate";

type SampleRow = { id: number; name: string; email: string };

const COLUMNS: DataTableColumn<SampleRow>[] = [
  { id: "name", header: "Họ tên", cell: (row) => row.name },
  { id: "email", header: "Email", cell: (row) => row.email },
];

const ROWS: SampleRow[] = [
  { id: 1, name: "Nguyễn Văn An", email: "an@example.com" },
  { id: 2, name: "Trần Thị Bình", email: "binh@example.com" },
];

const FILTERS = (
  <>
    <FormField label="Tìm theo tên hoặc email" type="search" />
    <Select
      label="Trạng thái thẻ"
      options={[
        { id: "active", label: "Đang hoạt động" },
        { id: "locked", label: "Đã khóa" },
      ]}
    />
  </>
);

const meta = {
  title: "Templates/ListPageTemplate",
  component: ListPageTemplate,
  args: {
    title: "Độc giả",
    description: "Danh sách độc giả đã đăng ký thẻ",
    actions: <Button>Thêm độc giả</Button>,
    filters: FILTERS,
    children: <DataTable label="Độc giả" columns={COLUMNS} rows={ROWS} />,
    pagination: <Pagination page={1} pageCount={5} onPageChange={fn()} />,
  },
} satisfies Meta<typeof ListPageTemplate>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Normal: Story = {};

export const Empty: Story = {
  args: {
    pagination: undefined,
    children: (
      <EmptyState
        title="Không tìm thấy độc giả phù hợp"
        description="Thử từ khóa khác hoặc bỏ bớt điều kiện lọc"
      />
    ),
  },
};

export const WithError: Story = {
  args: {
    pagination: undefined,
    children: (
      <ErrorState
        error={
          new ApiError({ kind: "timeout", code: CLIENT_ERROR_CODE.TIMEOUT, message: "timeout" })
        }
        onRetry={fn()}
      />
    ),
  },
};

export const LongContent: Story = {
  args: {
    title: "Độc giả có sách quá hạn trên ba mươi ngày cần liên hệ nhắc trả trong tuần này",
    description:
      "Danh sách được cập nhật mỗi sáng; độc giả đã được nhắc qua email trong bảy ngày gần nhất được đánh dấu riêng để tránh gửi trùng",
    actions: (
      <>
        <Button variant="secondary">Xuất danh sách ra tệp</Button>
        <Button>Gửi email nhắc trả cho tất cả</Button>
      </>
    ),
  },
};

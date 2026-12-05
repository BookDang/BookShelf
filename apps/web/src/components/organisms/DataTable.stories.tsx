import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";

import { Button } from "@/components/atoms/Button";
import { StatusBadge } from "@/components/molecules/StatusBadge";

import { DataTable, type DataTableColumn } from "./DataTable";
import { EmptyState } from "./EmptyState";

type SampleRow = {
  id: number;
  title: string;
  member: string;
  dueDate: string;
  isOverdue: boolean;
};

const COLUMNS: DataTableColumn<SampleRow>[] = [
  { id: "title", header: "Tên sách", cell: (row) => row.title, isRowHeader: true },
  { id: "member", header: "Độc giả", cell: (row) => row.member },
  { id: "dueDate", header: "Hạn trả", cell: (row) => row.dueDate },
  {
    id: "status",
    header: "Trạng thái",
    cell: (row) =>
      row.isOverdue ? (
        <StatusBadge tone="danger" label="Quá hạn" />
      ) : (
        <StatusBadge tone="info" label="Đang mượn" />
      ),
  },
];

const ROWS: SampleRow[] = [
  {
    id: 1,
    title: "Dế Mèn phiêu lưu ký",
    member: "Nguyễn Văn An",
    dueDate: "12/12/2026",
    isOverdue: false,
  },
  { id: 2, title: "Số đỏ", member: "Trần Thị Bình", dueDate: "01/12/2026", isOverdue: true },
  { id: 3, title: "Tắt đèn", member: "Lê Văn Cường", dueDate: "15/12/2026", isOverdue: false },
];

// Generic sample data: the table itself knows only columns and rows
const meta = {
  title: "Organisms/DataTable",
  component: DataTable<SampleRow>,
  args: { label: "Sách đang mượn", columns: COLUMNS, rows: ROWS, onRowAction: fn() },
} satisfies Meta<typeof DataTable<SampleRow>>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Normal: Story = {};

export const Empty: Story = {
  args: {
    rows: [],
    emptyState: (
      <EmptyState
        title="Không có sách đang mượn"
        description="Phiếu mượn mới sẽ hiện ở đây"
        headingLevel={3}
      />
    ),
  },
};

export const Loading: Story = { args: { isLoading: true } };

export const WithActionColumn: Story = {
  args: {
    onRowAction: undefined,
    columns: [
      ...COLUMNS,
      {
        id: "actions",
        header: "Thao tác",
        align: "end",
        cell: (row) => (
          <Button size="sm" variant="secondary" aria-label={`Gia hạn ${row.title}`}>
            Gia hạn
          </Button>
        ),
      },
    ],
  },
};

export const LongContent: Story = {
  args: {
    rows: [
      ...ROWS,
      {
        id: 4,
        title:
          "Tuyển tập truyện ngắn Việt Nam thế kỷ hai mươi qua các thời kỳ, tái bản lần thứ mười hai có sửa chữa và bổ sung",
        member: "Công Tôn Nữ Thị Hoàng Phương Thảo Nguyên Ngọc Bích",
        dueDate: "31/12/2026",
        isOverdue: true,
      },
    ],
  },
};

export const ManyRows: Story = {
  args: {
    rows: Array.from({ length: 50 }, (_, index) => ({
      id: index + 1,
      title: `Sách số ${index + 1}`,
      member: `Độc giả ${index + 1}`,
      dueDate: "20/12/2026",
      isOverdue: index % 7 === 0,
    })),
  },
};

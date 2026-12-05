import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Button } from "@/components/atoms/Button";

import { EmptyState } from "./EmptyState";

const meta = {
  title: "Organisms/EmptyState",
  component: EmptyState,
  args: { title: "Chưa có độc giả nào" },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TitleOnly: Story = {};

export const WithAction: Story = {
  args: {
    title: "Không tìm thấy sách phù hợp",
    description: "Thử từ khóa khác hoặc bỏ bớt điều kiện lọc",
    action: <Button variant="secondary">Bỏ lọc</Button>,
  },
};

export const LongContent: Story = {
  args: {
    title:
      "Không có kết quả cho “Tuyển tập truyện ngắn Việt Nam thế kỷ hai mươi qua các thời kỳ, tái bản lần thứ mười hai”",
    description:
      "Kiểm tra lại chính tả, dùng ít từ hơn hoặc tìm theo tên tác giả. Sách mới nhập có thể mất vài phút trước khi xuất hiện trong kết quả tìm kiếm.",
  },
};

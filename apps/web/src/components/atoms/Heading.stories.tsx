import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Heading } from "./Heading";

const meta = {
  title: "Atoms/Heading",
  component: Heading,
  args: { level: 1, children: "Phiếu mượn" },
} satisfies Meta<typeof Heading>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Levels: Story = {
  render: () => (
    <div style={{ display: "grid", gap: "var(--space-3)" }}>
      <Heading level={1}>Cấp 1: Phiếu mượn</Heading>
      <Heading level={2}>Cấp 2: Sách đang mượn</Heading>
      <Heading level={3}>Cấp 3: Lịch sử gia hạn</Heading>
      <Heading level={4}>Cấp 4: Ghi chú</Heading>
    </div>
  ),
};

export const SizeDiffersFromLevel: Story = { args: { level: 2, size: "sm" } };

export const LongContent: Story = {
  args: {
    children:
      "Tuyển tập truyện ngắn Việt Nam thế kỷ hai mươi qua các thời kỳ, tái bản lần thứ mười hai có sửa chữa và bổ sung",
  },
};

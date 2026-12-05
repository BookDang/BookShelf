import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { StatusBadge } from "./StatusBadge";

const meta = {
  title: "Molecules/StatusBadge",
  component: StatusBadge,
  args: { label: "Đang mượn", tone: "info" },
} satisfies Meta<typeof StatusBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Info: Story = {};

export const Tones: Story = {
  render: () => (
    <div style={{ display: "flex", gap: "var(--space-2)", flexWrap: "wrap" }}>
      <StatusBadge tone="neutral" label="Ngừng lưu hành" />
      <StatusBadge tone="info" label="Đang mượn" />
      <StatusBadge tone="success" label="Đã trả" />
      <StatusBadge tone="warning" label="Sắp đến hạn" />
      <StatusBadge tone="danger" label="Quá hạn" />
    </div>
  ),
};

export const LongContent: Story = {
  args: { tone: "warning", label: "Chờ thủ thư xác nhận tình trạng sách sau khi độc giả báo mất" },
  render: (args) => (
    <div style={{ maxWidth: "12rem" }}>
      <StatusBadge {...args} />
    </div>
  ),
};

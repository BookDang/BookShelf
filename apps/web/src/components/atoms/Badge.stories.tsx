import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Badge } from "./Badge";

const meta = {
  title: "Atoms/Badge",
  component: Badge,
  args: { children: "Thủ thư" },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Neutral: Story = {};

export const Tones: Story = {
  render: () => (
    <div style={{ display: "flex", gap: "var(--space-2)", flexWrap: "wrap" }}>
      <Badge tone="neutral">Trung tính</Badge>
      <Badge tone="info">Thông tin</Badge>
      <Badge tone="success">Thành công</Badge>
      <Badge tone="warning">Cảnh báo</Badge>
      <Badge tone="danger">Lỗi</Badge>
    </div>
  ),
};

export const LongContent: Story = {
  args: { children: "Một nhãn rất dài không nên xuất hiện nhưng vẫn không được làm vỡ bố cục" },
  render: (args) => (
    <div style={{ maxWidth: "12rem" }}>
      <Badge {...args} />
    </div>
  ),
};

import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Link } from "./Link";

const meta = {
  title: "Atoms/Link",
  component: Link,
  args: { href: "#", children: "Xem chi tiết" },
} satisfies Meta<typeof Link>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Inline: Story = {
  render: (args) => (
    <p>
      Độc giả còn 2 sách quá hạn. <Link {...args} />
    </p>
  ),
};

export const Standalone: Story = { args: { variant: "standalone", children: "Phiếu mượn" } };

export const LongContent: Story = {
  args: {
    children:
      "Tuyển tập truyện ngắn Việt Nam thế kỷ hai mươi qua các thời kỳ, tái bản lần thứ mười hai",
  },
  render: (args) => (
    <div style={{ maxWidth: "16rem" }}>
      <Link {...args} />
    </div>
  ),
};

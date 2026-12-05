import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { StaffSidebar } from "./StaffSidebar";

const ITEMS = [
  { href: "/staff", label: "Trang chủ" },
  { href: "/staff/checkout", label: "Quầy mượn trả" },
  { href: "/staff/loans", label: "Phiếu mượn" },
  { href: "/staff/members", label: "Độc giả" },
  { href: "/staff/books", label: "Đầu sách" },
];

const meta = {
  title: "Organisms/StaffSidebar",
  component: StaffSidebar,
  args: { items: ITEMS, currentPath: "/staff" },
  render: (args) => (
    <div style={{ width: "var(--sidebar-width)" }}>
      <StaffSidebar {...args} />
    </div>
  ),
} satisfies Meta<typeof StaffSidebar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Home: Story = {};

export const DetailPage: Story = { args: { currentPath: "/staff/loans/5" } };

export const LongContent: Story = {
  args: {
    currentPath: "/staff/reports",
    items: [
      ...ITEMS,
      { href: "/staff/reports", label: "Báo cáo thống kê lượt mượn theo thể loại và theo tháng" },
    ],
  },
};

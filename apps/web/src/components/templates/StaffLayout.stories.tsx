import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Heading } from "@/components/atoms/Heading";
import { AppHeader } from "@/components/organisms/AppHeader";
import { StaffSidebar } from "@/components/organisms/StaffSidebar";

import { StaffLayout } from "./StaffLayout";

const NAV = [
  { href: "/staff", label: "Trang chủ" },
  { href: "/staff/checkout", label: "Quầy mượn trả" },
  { href: "/staff/loans", label: "Phiếu mượn" },
  { href: "/staff/members", label: "Độc giả" },
];

const meta = {
  title: "Templates/StaffLayout",
  component: StaffLayout,
  args: {
    header: <AppHeader homeHref="/staff" user={{ name: "Nguyễn Văn An", roleLabel: "Thủ thư" }} />,
    sidebar: <StaffSidebar items={NAV} currentPath="/staff/loans" />,
    children: (
      <>
        <Heading level={1}>Phiếu mượn</Heading>
        <p>Nội dung của trang đặt ở đây.</p>
      </>
    ),
  },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof StaffLayout>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Normal: Story = {};

export const LongContent: Story = {
  args: {
    children: (
      <>
        <Heading level={1}>
          Báo cáo thống kê lượt mượn theo thể loại, theo tháng và theo nhóm độc giả trong năm 2026
        </Heading>
        {Array.from({ length: 30 }, (_, index) => (
          <p key={index}>
            Đoạn {index + 1}: nội dung rất dài để kiểm tra rằng menu bên trái và thanh trên cùng vẫn
            đúng chỗ khi trang cuộn.
          </p>
        ))}
      </>
    ),
  },
};

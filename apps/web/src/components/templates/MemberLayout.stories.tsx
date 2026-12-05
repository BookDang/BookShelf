import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Heading } from "@/components/atoms/Heading";
import { AppHeader } from "@/components/organisms/AppHeader";

import { MemberLayout } from "./MemberLayout";

const meta = {
  title: "Templates/MemberLayout",
  component: MemberLayout,
  args: {
    header: <AppHeader homeHref="/" user={{ name: "Trần Thị Bình" }} />,
    footer: "Thư viện BookShelf · Mở cửa 8:00–20:00, thứ Hai đến thứ Bảy",
    children: (
      <>
        <Heading level={1}>Sách đang mượn</Heading>
        <p>Nội dung của trang đặt ở đây.</p>
      </>
    ),
  },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof MemberLayout>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Normal: Story = {};

// The narrowest phone the member area supports (NFR-07-04)
export const Phone: Story = {
  render: (args) => (
    <div style={{ width: "var(--layout-member-min-width)" }}>
      <MemberLayout {...args} />
    </div>
  ),
};

export const LongContent: Story = {
  args: {
    header: (
      <AppHeader
        homeHref="/"
        user={{ name: "Công Tôn Nữ Thị Hoàng Phương Thảo Nguyên Ngọc Bích" }}
      />
    ),
    children: (
      <>
        <Heading level={1}>
          Tuyển tập truyện ngắn Việt Nam thế kỷ hai mươi qua các thời kỳ, tái bản lần thứ mười hai
        </Heading>
        {Array.from({ length: 20 }, (_, index) => (
          <p key={index}>Đoạn {index + 1}: nội dung rất dài để kiểm tra trang khi cuộn.</p>
        ))}
      </>
    ),
  },
};

import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";

import { AppHeader } from "./AppHeader";

const meta = {
  title: "Organisms/AppHeader",
  component: AppHeader,
  args: {
    homeHref: "/staff",
    user: { name: "Nguyễn Văn An", roleLabel: "Thủ thư" },
    onSignOut: fn(),
  },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof AppHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Staff: Story = {};

export const Member: Story = { args: { homeHref: "/", user: { name: "Trần Thị Bình" } } };

export const SignedOut: Story = { args: { user: undefined, onSignOut: undefined } };

export const SigningOut: Story = { args: { isSigningOut: true } };

export const LongContent: Story = {
  args: {
    user: {
      name: "Công Tôn Nữ Thị Hoàng Phương Thảo Nguyên Ngọc Bích",
      roleLabel: "Quản trị viên hệ thống",
    },
  },
};

export const NarrowScreen: Story = {
  args: { homeHref: "/", user: { name: "Công Tôn Nữ Thị Hoàng Phương Thảo" } },
  render: (args) => (
    <div style={{ width: "var(--layout-member-min-width)" }}>
      <AppHeader {...args} />
    </div>
  ),
};

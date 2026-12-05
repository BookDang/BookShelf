import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";

import { Button } from "./Button";

const meta = {
  title: "Atoms/Button",
  component: Button,
  args: { children: "Lưu", onPress: fn() },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};

export const Secondary: Story = { args: { variant: "secondary", children: "Hủy" } };

export const Danger: Story = { args: { variant: "danger", children: "Xóa đầu sách" } };

export const Ghost: Story = { args: { variant: "ghost", children: "Đăng xuất" } };

export const Small: Story = { args: { size: "sm", children: "Sửa" } };

export const Pending: Story = { args: { isPending: true, children: "Đang lưu" } };

export const Disabled: Story = { args: { isDisabled: true } };

export const LongContent: Story = {
  args: { children: "Xác nhận trả toàn bộ sách của phiếu mượn và tính phí phạt quá hạn" },
};

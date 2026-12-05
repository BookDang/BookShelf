import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Input } from "./Input";

// An input alone has no visible label; on screens it always sits inside a
// FormField or a ScanInput, which link it to their label
const meta = {
  title: "Atoms/Input",
  component: Input,
  args: { "aria-label": "Mã bản sách" },
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const Placeholder: Story = { args: { placeholder: "Ví dụ: BS-000123" } };

export const Disabled: Story = { args: { defaultValue: "BS-000123", disabled: true } };

export const LongContent: Story = {
  args: {
    defaultValue:
      "Một giá trị rất dài được dán vào ô nhập để kiểm tra rằng ô không làm vỡ bố cục của trang",
  },
};

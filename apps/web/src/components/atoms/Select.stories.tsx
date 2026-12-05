import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";

import { Select } from "./Select";

const OPTIONS = [
  { id: "all", label: "Tất cả" },
  { id: "on_loan", label: "Đang mượn" },
  { id: "overdue", label: "Quá hạn" },
  { id: "returned", label: "Đã trả" },
];

const meta = {
  title: "Atoms/Select",
  component: Select,
  args: { label: "Trạng thái", options: OPTIONS, onChange: fn() },
  parameters: { layout: "padded" },
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const Selected: Story = { args: { defaultValue: "overdue" } };

export const WithDescription: Story = {
  args: { description: "Chỉ áp dụng cho phiếu mượn trong năm nay" },
};

export const WithError: Story = {
  args: { isRequired: true, errorMessage: "Vui lòng chọn trạng thái" },
};

export const Disabled: Story = { args: { isDisabled: true, defaultValue: "all" } };

export const LongContent: Story = {
  args: {
    label: "Thể loại sách theo khung phân loại của thư viện quốc gia",
    defaultValue: "long",
    options: [
      ...OPTIONS,
      {
        id: "long",
        label: "Khoa học xã hội, nhân văn và các ngành liên quan đến giáo dục phổ thông",
      },
    ],
  },
};

import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";

import { ScanInput } from "./ScanInput";

const meta = {
  title: "Molecules/ScanInput",
  component: ScanInput,
  args: {
    label: "Mã bản sách",
    description: "Quét mã vạch hoặc gõ mã rồi nhấn Enter",
    onScan: fn(),
    // Stories render side by side in the docs page; only the screen focuses it
    autoFocus: false,
  },
} satisfies Meta<typeof ScanInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Ready: Story = {};

export const Pending: Story = { args: { isPending: true } };

export const WithError: Story = {
  args: { errorMessage: "Không tìm thấy bản sách có mã BS-999999" },
};

export const LongContent: Story = {
  args: {
    label: "Mã bản sách hoặc mã thẻ độc giả (quét lần lượt từng mã)",
    errorMessage:
      "Bản sách BS-000123 đang được độc giả khác mượn đến hết ngày 20/12/2026, không thể thêm vào phiếu này",
  },
  render: (args) => (
    <div style={{ maxWidth: "24rem" }}>
      <ScanInput {...args} />
    </div>
  ),
};

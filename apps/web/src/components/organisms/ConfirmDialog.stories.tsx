import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";

import { ConfirmDialog } from "./ConfirmDialog";

const meta = {
  title: "Organisms/ConfirmDialog",
  component: ConfirmDialog,
  args: {
    isOpen: true,
    onOpenChange: fn(),
    onConfirm: fn(),
    title: "Hủy phiếu mượn?",
    children:
      "Phiếu mượn số 125 sẽ bị hủy và sách trở lại trạng thái sẵn sàng. Không thể hoàn tác.",
    confirmLabel: "Hủy phiếu",
    cancelLabel: "Giữ phiếu",
  },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof ConfirmDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Danger: Story = {};

export const Primary: Story = {
  args: {
    tone: "primary",
    title: "Gia hạn sách?",
    children: "Hạn trả mới là 26/12/2026.",
    confirmLabel: "Gia hạn",
    cancelLabel: "Hủy",
  },
};

export const Pending: Story = { args: { isPending: true } };

export const WithError: Story = {
  args: { errorMessage: "Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại." },
};

export const LongContent: Story = {
  args: {
    title:
      "Xóa đầu sách “Tuyển tập truyện ngắn Việt Nam thế kỷ hai mươi qua các thời kỳ, tái bản lần thứ mười hai”?",
    children:
      "Đầu sách và toàn bộ 12 bản sách thuộc đầu sách này sẽ bị xóa khỏi danh mục. Lịch sử mượn trả vẫn được giữ lại cho báo cáo. Thao tác này không thể hoàn tác.",
    confirmLabel: "Xóa đầu sách và các bản sách",
    errorMessage: "Đầu sách còn 2 bản đang được mượn, không thể xóa.",
  },
};

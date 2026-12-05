import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useEffect } from "react";

import { Button } from "@/components/atoms/Button";

import { showToast, Toaster, toastQueue, type ToastTone } from "./Toaster";

type ToasterStoryArgs = {
  messages: { message: string; tone: ToastTone }[];
};

// Shows the given messages once the story mounts and clears them when it leaves
function ToasterWithMessages({ messages }: ToasterStoryArgs) {
  useEffect(() => {
    const keys = messages.map(({ message, tone }) => showToast(message, tone));
    return () => {
      for (const key of keys) toastQueue.close(key);
    };
  }, [messages]);

  return (
    <>
      <Button variant="secondary" onPress={() => showToast("Đã lưu thay đổi", "success")}>
        Hiện thêm một thông báo
      </Button>
      <Toaster />
    </>
  );
}

const meta = {
  title: "Organisms/Toaster",
  component: ToasterWithMessages,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof ToasterWithMessages>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Success: Story = {
  args: { messages: [{ message: "Đã gia hạn sách đến 26/12/2026", tone: "success" }] },
};

export const WithError: Story = {
  args: {
    messages: [
      { message: "Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.", tone: "danger" },
    ],
  },
};

export const LongContent: Story = {
  args: {
    messages: [
      { message: "Đã gửi email nhắc trả sách", tone: "info" },
      {
        message:
          "Không thể hủy phiếu mượn số 125 vì một trong các bản sách đã được trả; tải lại trang để xem trạng thái mới nhất của phiếu",
        tone: "danger",
      },
    ],
  },
};

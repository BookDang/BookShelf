import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Button } from "@/components/atoms/Button";
import { Link } from "@/components/atoms/Link";

import { StatusPageTemplate } from "./StatusPageTemplate";

const meta = {
  title: "Templates/StatusPageTemplate",
  component: StatusPageTemplate,
  args: {
    title: "Không tìm thấy trang",
    message: "Đường dẫn không đúng hoặc trang đã bị xóa.",
    action: (
      <Link href="/" variant="standalone">
        Về trang chủ
      </Link>
    ),
  },
} satisfies Meta<typeof StatusPageTemplate>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NotFound: Story = {};

export const WithError: Story = {
  args: {
    title: "Đã xảy ra lỗi",
    message: "Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.",
    action: <Button>Thử lại</Button>,
  },
};

export const LongContent: Story = {
  args: {
    title: "Không có quyền truy cập trang quản lý tài khoản nhân viên của thư viện",
    message:
      "Trang này dành cho quản trị viên. Nếu bạn cần quyền truy cập, hãy liên hệ quản trị viên của thư viện để được cấp vai trò phù hợp với công việc.",
  },
};

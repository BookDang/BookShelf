import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Button } from "@/components/atoms/Button";
import { FormField } from "@/components/molecules/FormField";

import { FormPageTemplate } from "./FormPageTemplate";

const meta = {
  title: "Templates/FormPageTemplate",
  component: FormPageTemplate,
  args: {
    title: "Đăng nhập",
    description: "Dùng email và mật khẩu thư viện đã cấp",
    children: (
      <form style={{ display: "grid", gap: "var(--space-4)" }}>
        <FormField label="Email" type="email" isRequired />
        <FormField label="Mật khẩu" type="password" isRequired />
        <Button type="submit">Đăng nhập</Button>
      </form>
    ),
  },
} satisfies Meta<typeof FormPageTemplate>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Normal: Story = {};

export const WithError: Story = {
  args: {
    children: (
      <form style={{ display: "grid", gap: "var(--space-4)" }}>
        <p role="alert">Email hoặc mật khẩu không đúng</p>
        <FormField
          label="Email"
          type="email"
          isRequired
          defaultValue="ten@"
          errorMessage="Email không đúng định dạng"
        />
        <FormField
          label="Mật khẩu"
          type="password"
          isRequired
          errorMessage="Vui lòng nhập mật khẩu"
        />
        <Button type="submit">Đăng nhập</Button>
      </form>
    ),
  },
};

export const LongContent: Story = {
  args: {
    title: "Đăng ký thẻ độc giả mới cho học sinh, sinh viên và cán bộ của các trường trên địa bàn",
    description:
      "Điền đầy đủ thông tin theo giấy tờ tùy thân. Thủ thư sẽ kiểm tra và kích hoạt thẻ trong vòng một ngày làm việc; độc giả nhận email hướng dẫn đặt mật khẩu sau khi thẻ được kích hoạt.",
  },
};

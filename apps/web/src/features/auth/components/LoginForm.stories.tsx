import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";

import { LoginForm } from "./LoginForm";

function binding(name: string, value = "", errorMessage?: string) {
  return { name, value, onChange: fn(), onBlur: fn(), inputRef: null, errorMessage };
}

const meta = {
  title: "Features/Auth/LoginForm",
  component: LoginForm,
  args: {
    email: binding("email"),
    password: binding("password"),
    isSubmitting: false,
    onSubmit: fn(),
  },
  render: (args) => (
    <div style={{ maxWidth: "24rem" }}>
      <LoginForm {...args} />
    </div>
  ),
} satisfies Meta<typeof LoginForm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const Submitting: Story = {
  args: {
    email: binding("email", "an@example.com"),
    password: binding("password", "secret"),
    isSubmitting: true,
  },
};

export const WithError: Story = {
  args: {
    email: binding("email", "an@", "Email không đúng định dạng"),
    password: binding("password", "", "Vui lòng nhập thông tin này"),
    formError: "Email hoặc mật khẩu không đúng",
  },
};

export const LongContent: Story = {
  args: {
    email: binding(
      "email",
      "cong.ton.nu.thi.hoang.phuong.thao.nguyen.ngoc.bich@truong-dai-hoc.example.edu.vn",
    ),
    password: binding("password", "secret"),
    formError: "Bạn đã đăng nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút",
  },
};

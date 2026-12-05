import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";

import { FormField } from "./FormField";

// Also shows the FieldDescription and FieldError atoms, which only appear
// inside a field
const meta = {
  title: "Molecules/FormField",
  component: FormField,
  args: { label: "Email", type: "email", onChange: fn() },
} satisfies Meta<typeof FormField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const RequiredWithDescription: Story = {
  args: {
    isRequired: true,
    description: "Dùng để nhận thư nhắc hạn trả sách",
    placeholder: "ten@example.com",
  },
};

export const WithError: Story = {
  args: {
    isRequired: true,
    defaultValue: "ten@",
    errorMessage: "Email không đúng định dạng",
  },
};

export const Disabled: Story = { args: { isDisabled: true, defaultValue: "ten@example.com" } };

export const LongContent: Story = {
  args: {
    label: "Địa chỉ liên hệ đầy đủ gồm số nhà, đường, phường, quận và tỉnh thành",
    type: "text",
    defaultValue:
      "Số 123 đường Nguyễn Thị Minh Khai, phường Bến Thành, quận 1, thành phố Hồ Chí Minh, Việt Nam",
    description:
      "Ghi đúng như trên giấy tờ tùy thân; thư viện dùng địa chỉ này khi cần liên hệ về sách mượn quá hạn lâu ngày",
    errorMessage:
      "Địa chỉ quá dài: tối đa 200 ký tự, vui lòng rút gọn tên đường hoặc bỏ phần không cần thiết",
  },
  render: (args) => (
    <div style={{ maxWidth: "24rem" }}>
      <FormField {...args} />
    </div>
  ),
};

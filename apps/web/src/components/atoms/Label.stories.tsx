import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Label } from "./Label";

const meta = {
  title: "Atoms/Label",
  component: Label,
  args: { children: "Email" },
} satisfies Meta<typeof Label>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Normal: Story = {};

export const Required: Story = { args: { isRequired: true } };

export const LongContent: Story = {
  args: { children: "Địa chỉ liên hệ đầy đủ gồm số nhà, đường, phường, quận và tỉnh thành" },
};

import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import styles from "./Tokens.module.css";

// Base values of tokens.css, shown in the pattern library (ADR-0005 section 2)
const meta = {
  title: "Foundations/Tokens",
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const COLOUR_PAIRS = [
  ["--color-text", "--color-surface", "Chữ chính trên nền trang"],
  ["--color-text-muted", "--color-surface", "Chữ phụ trên nền trang"],
  ["--color-on-primary", "--color-primary", "Nút chính"],
  ["--color-on-danger", "--color-danger", "Nút nguy hiểm"],
  ["--color-danger", "--color-danger-surface", "Thông báo lỗi"],
  ["--color-success", "--color-success-surface", "Thành công"],
  ["--color-warning", "--color-warning-surface", "Cảnh báo"],
  ["--color-info", "--color-info-surface", "Thông tin"],
  ["--color-neutral", "--color-neutral-surface", "Trung tính"],
] as const;

export const Colours: Story = {
  render: () => (
    <ul className={styles.swatches}>
      {COLOUR_PAIRS.map(([text, background, label]) => (
        <li
          key={`${text}-${background}`}
          className={styles.swatch}
          style={{ color: `var(${text})`, background: `var(${background})` }}
        >
          <strong>{label}</strong>
          <code>
            {text} / {background}
          </code>
        </li>
      ))}
    </ul>
  ),
};

const FONT_SIZES = ["xs", "sm", "md", "lg", "xl", "2xl", "3xl"] as const;

export const Typography: Story = {
  render: () => (
    <ul className={styles.type}>
      {FONT_SIZES.map((size) => (
        <li key={size} style={{ fontSize: `var(--font-size-${size})` }}>
          --font-size-{size}: Thư viện BookShelf — mượn trả sách dễ dàng
        </li>
      ))}
    </ul>
  ),
};

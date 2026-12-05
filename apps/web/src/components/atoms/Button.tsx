"use client";

import {
  Button as AriaButton,
  type ButtonProps as AriaButtonProps,
  composeRenderProps,
} from "react-aria-components";

import { classNames } from "@/lib/class-names";

import styles from "./Button.module.css";
import { Spinner } from "./Spinner";

export type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";

export type ButtonProps = Omit<AriaButtonProps, "className" | "style"> & {
  variant?: ButtonVariant;
  size?: "md" | "sm";
};

// React Aria handles Enter, Space, focus and the pending state (it keeps the
// button focusable but ignores presses); this atom only adds the base styles
// (ADR-0005 section 1)
export function Button({ variant = "primary", size = "md", children, ...props }: ButtonProps) {
  return (
    <AriaButton {...props} className={classNames(styles.button, styles[variant], styles[size])}>
      {composeRenderProps(children, (content, { isPending }) => (
        <>
          {isPending && <Spinner size="sm" label="Đang xử lý" />}
          {content}
        </>
      ))}
    </AriaButton>
  );
}

"use client";

import {
  Button as AriaButton,
  Text,
  UNSTABLE_Toast as Toast,
  UNSTABLE_ToastContent as ToastContent,
  UNSTABLE_ToastQueue as ToastQueue,
  UNSTABLE_ToastRegion as ToastRegion,
} from "react-aria-components";

import { classNames } from "@/lib/class-names";
import { presentError } from "@/lib/errors/present-error";

import styles from "./Toaster.module.css";

export type ToastTone = "info" | "success" | "danger";

export type ToastMessage = {
  message: string;
  tone: ToastTone;
};

// Messages that stay readable long enough; an error stays until it is closed,
// so nobody misses it (WCAG 2.2.1)
const TIMEOUT_MS = 8_000;

// One queue for the whole app: a hook or a screen adds a message, the
// Toaster in the root layout shows it
export const toastQueue = new ToastQueue<ToastMessage>({ maxVisibleToasts: 3 });

export function showToast(message: string, tone: ToastTone = "info"): string {
  return toastQueue.add({ message, tone }, tone === "danger" ? {} : { timeout: TIMEOUT_MS });
}

// For an action that failed with nothing on the screen to show it, e.g. a
// mutation started from a table row (api-conventions.md section 11.5).
// A cancelled request shows nothing.
export function showErrorToast(
  error: unknown,
  messages?: Readonly<Partial<Record<string, string>>>,
): string | null {
  const presentation = presentError(error, { messages });
  if (presentation.kind === "silent") return null;
  return showToast(presentation.message, "danger");
}

// Floating messages. React Aria announces each new one to screen readers,
// lets the keyboard reach the region with F6 and returns the focus when the
// last one closes (ADR-0005 section 1).
export function Toaster() {
  return (
    <ToastRegion queue={toastQueue} aria-label="Thông báo" className={styles.region}>
      {({ toast }) => (
        <Toast toast={toast} className={classNames(styles.toast, styles[toast.content.tone])}>
          <ToastContent className={styles.content}>
            <Text slot="title">{toast.content.message}</Text>
          </ToastContent>
          <AriaButton slot="close" aria-label="Đóng thông báo" className={styles.close}>
            <span aria-hidden="true">✕</span>
          </AriaButton>
        </Toast>
      )}
    </ToastRegion>
  );
}

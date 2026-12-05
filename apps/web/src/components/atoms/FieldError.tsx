"use client";

import { FieldError as AriaFieldError } from "react-aria-components";

import styles from "./FieldError.module.css";

// The error under a field; shown only while the field is invalid, and read by
// screen readers together with the field (NFR-07-03)
export function FieldError({ children }: { children?: string }) {
  return <AriaFieldError className={styles.error}>{children}</AriaFieldError>;
}

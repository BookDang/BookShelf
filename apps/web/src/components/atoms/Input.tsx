"use client";

import type { Ref } from "react";
import { Input as AriaInput, type InputProps as AriaInputProps } from "react-aria-components";

import styles from "./Input.module.css";

export type InputProps = Omit<AriaInputProps, "className" | "style"> & {
  ref?: Ref<HTMLInputElement>;
};

// Used inside a React Aria field (FormField, ScanInput), which links it to the
// label, the description and the error message
export function Input(props: InputProps) {
  return <AriaInput {...props} className={styles.input} />;
}

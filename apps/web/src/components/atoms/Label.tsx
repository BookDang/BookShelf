"use client";

import { Label as AriaLabel, type LabelProps as AriaLabelProps } from "react-aria-components";

import styles from "./Label.module.css";

type LabelProps = Omit<AriaLabelProps, "className" | "style"> & {
  // Adds a visual mark; the field itself tells screen readers it is required
  isRequired?: boolean;
};

// Inside a React Aria field the label is linked to its input automatically
export function Label({ isRequired = false, children, ...props }: LabelProps) {
  return (
    <AriaLabel {...props} className={styles.label}>
      {children}
      {isRequired && (
        <span aria-hidden="true" className={styles.required}>
          {" *"}
        </span>
      )}
    </AriaLabel>
  );
}

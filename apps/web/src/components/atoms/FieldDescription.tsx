"use client";

import { Text } from "react-aria-components";

import styles from "./FieldDescription.module.css";

// A hint under a field, read by screen readers together with the field
export function FieldDescription({ children }: { children: string }) {
  return (
    <Text slot="description" className={styles.description}>
      {children}
    </Text>
  );
}

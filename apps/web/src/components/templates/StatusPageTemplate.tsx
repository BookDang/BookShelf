import type { ReactNode } from "react";

import { Heading } from "@/components/atoms/Heading";

import styles from "./StatusPageTemplate.module.css";

type StatusPageTemplateProps = {
  title: string;
  message: string;
  // e.g. a link home or a button to try again
  action?: ReactNode;
};

// A page that only explains a state: not found, no access, an error
// (NFR-03-04). The caller places it inside <main>.
export function StatusPageTemplate({ title, message, action }: StatusPageTemplateProps) {
  return (
    <div className={styles.page}>
      <Heading level={1}>{title}</Heading>
      <p className={styles.message}>{message}</p>
      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
}

import type { ReactNode } from "react";

import { Heading, type HeadingLevel } from "@/components/atoms/Heading";

import styles from "./EmptyState.module.css";

type EmptyStateProps = {
  title: string;
  description?: string;
  // e.g. a button to add the first item or to clear the filters
  action?: ReactNode;
  headingLevel?: HeadingLevel;
};

// Shown where a list would be when it has nothing to show
export function EmptyState({ title, description, action, headingLevel = 2 }: EmptyStateProps) {
  return (
    <div className={styles.empty}>
      <Heading level={headingLevel} size="md">
        {title}
      </Heading>
      {description && <p className={styles.description}>{description}</p>}
      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
}

import type { ReactNode } from "react";

import { classNames } from "@/lib/class-names";

import styles from "./Badge.module.css";

export type BadgeTone = "neutral" | "info" | "success" | "warning" | "danger";

type BadgeProps = {
  tone?: BadgeTone;
  children: ReactNode;
};

// A short label on a tinted background. The text carries the meaning; the
// colour only supports it (NFR-08). Plain HTML, no interaction.
export function Badge({ tone = "neutral", children }: BadgeProps) {
  return <span className={classNames(styles.badge, styles[tone])}>{children}</span>;
}

import { Badge, type BadgeTone } from "@/components/atoms/Badge";

import styles from "./StatusBadge.module.css";

type StatusBadgeProps = {
  label: string;
  tone: BadgeTone;
};

// A mark per tone, so the state does not rest on colour alone (NFR-08); the
// mark is decoration, the label is what screen readers read
const MARKS: Record<BadgeTone, string> = {
  neutral: "•",
  info: "i",
  success: "✓",
  warning: "!",
  danger: "✕",
};

// Knows tones, not business states: a module's model/ maps "on loan",
// "overdue"… to a label and a tone (overview 6.4, rule 2)
export function StatusBadge({ label, tone }: StatusBadgeProps) {
  return (
    <Badge tone={tone}>
      <span aria-hidden="true" className={styles.mark}>
        {MARKS[tone]}
      </span>
      {label}
    </Badge>
  );
}

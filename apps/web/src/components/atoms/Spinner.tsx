import { classNames } from "@/lib/class-names";

import styles from "./Spinner.module.css";

type SpinnerProps = {
  // Read by screen readers; the circle itself is decoration
  label?: string;
  size?: "sm" | "md" | "lg";
};

// Plain HTML: no interaction, so it also renders in Server Components
export function Spinner({ label = "Đang tải", size = "md" }: SpinnerProps) {
  return (
    <span role="status" className={styles.spinner}>
      <span aria-hidden="true" className={classNames(styles.circle, styles[size])} />
      <span className="visually-hidden">{label}</span>
    </span>
  );
}

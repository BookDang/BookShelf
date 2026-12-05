import type { ReactNode } from "react";

import { MAIN_CONTENT_ID, SkipLink } from "./SkipLink";
import styles from "./StaffLayout.module.css";

type StaffLayoutProps = {
  header: ReactNode;
  sidebar: ReactNode;
  children: ReactNode;
};

// Frame of the staff area: header on top, menu on the left, page on the
// right. Built for screens from 1280 px wide (NFR-07-04); narrower windows
// scroll sideways instead of squeezing the tables.
export function StaffLayout({ header, sidebar, children }: StaffLayoutProps) {
  return (
    <div className={styles.layout}>
      <SkipLink />
      <div className={styles.header}>{header}</div>
      <aside className={styles.sidebar}>{sidebar}</aside>
      <main id={MAIN_CONTENT_ID} tabIndex={-1} className={styles.main}>
        {children}
      </main>
    </div>
  );
}

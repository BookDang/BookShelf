import type { ReactNode } from "react";

import styles from "./MemberLayout.module.css";
import { MAIN_CONTENT_ID, SkipLink } from "./SkipLink";

type MemberLayoutProps = {
  header: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
};

// Frame of the member area: phone first, from 360 px wide (NFR-07-04); on a
// wide screen the content keeps a readable width in the middle
export function MemberLayout({ header, footer, children }: MemberLayoutProps) {
  return (
    <div className={styles.layout}>
      <SkipLink />
      {header}
      <main id={MAIN_CONTENT_ID} tabIndex={-1} className={styles.main}>
        {children}
      </main>
      {footer && <footer className={styles.footer}>{footer}</footer>}
    </div>
  );
}

import styles from "./SkipLink.module.css";

export const MAIN_CONTENT_ID = "main-content";

// The first stop of the Tab key: jumps over the header and the menu to the
// content of the page (NFR-08-02, WCAG 2.4.1)
export function SkipLink() {
  return (
    <a href={`#${MAIN_CONTENT_ID}`} className={styles.skip}>
      Bỏ qua menu, tới nội dung chính
    </a>
  );
}

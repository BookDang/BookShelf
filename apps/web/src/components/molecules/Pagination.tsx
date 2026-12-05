"use client";

import { Button } from "@/components/atoms/Button";

import styles from "./Pagination.module.css";

type PaginationProps = {
  // From 1, as in page-number paging (api-conventions.md section 3.1)
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  // Names the navigation region when a page has more than one list
  label?: string;
};

// Previous and next buttons around "Trang x / y". At the first and the last
// page the matching button is disabled. Nothing is drawn for a single page.
export function Pagination({
  page,
  pageCount,
  onPageChange,
  label = "Phân trang",
}: PaginationProps) {
  if (pageCount <= 1) return null;

  return (
    <nav aria-label={label} className={styles.pagination}>
      <Button variant="secondary" isDisabled={page <= 1} onPress={() => onPageChange(page - 1)}>
        Trang trước
      </Button>
      <span className={styles.status} aria-live="polite">
        Trang {page} / {pageCount}
      </span>
      <Button
        variant="secondary"
        isDisabled={page >= pageCount}
        onPress={() => onPageChange(page + 1)}
      >
        Trang sau
      </Button>
    </nav>
  );
}

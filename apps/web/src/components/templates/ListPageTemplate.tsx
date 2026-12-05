import type { ReactNode } from "react";

import { Heading } from "@/components/atoms/Heading";

import styles from "./ListPageTemplate.module.css";

type ListPageTemplateProps = {
  title: string;
  description?: string;
  // Buttons next to the title, e.g. "Thêm đầu sách"
  actions?: ReactNode;
  // Search box and filters above the list
  filters?: ReactNode;
  // The list itself: a DataTable, an EmptyState or an ErrorState
  children: ReactNode;
  pagination?: ReactNode;
};

// A page whose content is one list (books, members, loans)
export function ListPageTemplate({
  title,
  description,
  actions,
  filters,
  children,
  pagination,
}: ListPageTemplateProps) {
  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <div className={styles.titles}>
          <Heading level={1}>{title}</Heading>
          {description && <p className={styles.description}>{description}</p>}
        </div>
        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
      {filters && (
        <search aria-label="Tìm kiếm và lọc" className={styles.filters}>
          {filters}
        </search>
      )}
      {children}
      {pagination && <div className={styles.pagination}>{pagination}</div>}
    </div>
  );
}

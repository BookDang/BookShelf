"use client";

import type { ReactNode } from "react";
import { Cell, Column, type Key, Row, Table, TableBody, TableHeader } from "react-aria-components";

import { Spinner } from "@/components/atoms/Spinner";
import { classNames } from "@/lib/class-names";

import styles from "./DataTable.module.css";

export type DataTableColumn<TRow> = {
  id: string;
  header: string;
  cell: (row: TRow) => ReactNode;
  // Names the row for screen readers; the first column when none is marked
  isRowHeader?: boolean;
  align?: "start" | "end";
};

type DataTableProps<TRow extends { id: Key }> = {
  // Read by screen readers as the name of the table
  label: string;
  columns: readonly DataTableColumn<TRow>[];
  rows: readonly TRow[];
  // Shown when there is no row, e.g. an EmptyState
  emptyState?: ReactNode;
  isLoading?: boolean;
  // Enter or a click on a row, e.g. to open its detail page
  onRowAction?: (id: Key) => void;
};

// A table that knows columns and rows, not what they hold (overview 6.4,
// rule 3). React Aria makes it a grid: the arrow keys move between rows and
// cells, Enter runs onRowAction, Tab leaves the table.
export function DataTable<TRow extends { id: Key }>({
  label,
  columns,
  rows,
  emptyState = "Không có dữ liệu",
  isLoading = false,
  onRowAction,
}: DataTableProps<TRow>) {
  const hasRowHeader = columns.some((column) => column.isRowHeader);
  const tableColumns = columns.map((column, index) => ({
    ...column,
    isRowHeader: column.isRowHeader ?? (!hasRowHeader && index === 0),
  }));

  return (
    <div className={styles.container}>
      <Table
        aria-label={label}
        aria-busy={isLoading || undefined}
        onRowAction={onRowAction}
        className={classNames(styles.table, onRowAction && styles.actionable)}
      >
        <TableHeader columns={tableColumns}>
          {(column) => (
            <Column
              id={column.id}
              isRowHeader={column.isRowHeader}
              className={classNames(styles.column, column.align === "end" && styles.end)}
            >
              {column.header}
            </Column>
          )}
        </TableHeader>
        <TableBody
          items={isLoading ? [] : rows}
          dependencies={[tableColumns]}
          renderEmptyState={() => (
            <div className={styles.empty}>
              {isLoading ? <Spinner label="Đang tải dữ liệu" /> : emptyState}
            </div>
          )}
        >
          {(row) => (
            <Row id={row.id} columns={tableColumns} className={styles.row}>
              {(column) => (
                <Cell className={classNames(styles.cell, column.align === "end" && styles.end)}>
                  {column.cell(row)}
                </Cell>
              )}
            </Row>
          )}
        </TableBody>
      </Table>
    </div>
  );
}

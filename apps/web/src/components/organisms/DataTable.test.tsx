// @vitest-environment happy-dom
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DataTable, type DataTableColumn } from "./DataTable";

type Row = { id: number; title: string; copies: number };

const COLUMNS: DataTableColumn<Row>[] = [
  { id: "title", header: "Tên sách", cell: (row) => row.title },
  { id: "copies", header: "Số bản", cell: (row) => row.copies, align: "end" },
];
const ROWS: Row[] = [
  { id: 1, title: "Số đỏ", copies: 3 },
  { id: 2, title: "Tắt đèn", copies: 5 },
];

describe("DataTable", () => {
  it("draws a named table with a header row and one row per item", () => {
    render(<DataTable label="Đầu sách" columns={COLUMNS} rows={ROWS} />);

    const table = screen.getByRole("grid", { name: "Đầu sách" });
    const rows = within(table).getAllByRole("row");
    expect(rows.map((row) => row.textContent)).toEqual(["Tên sáchSố bản", "Số đỏ3", "Tắt đèn5"]);
    // The first column names each row when no column is marked
    expect(
      within(table)
        .getAllByRole("rowheader")
        .map((cell) => cell.textContent),
    ).toEqual(["Số đỏ", "Tắt đèn"]);
  });

  it("moves between rows with the arrow keys and runs the row action on Enter", async () => {
    const user = userEvent.setup();
    const onRowAction = vi.fn();
    render(<DataTable label="Đầu sách" columns={COLUMNS} rows={ROWS} onRowAction={onRowAction} />);

    await user.tab();
    await user.keyboard("{ArrowDown}");
    await user.keyboard("{ArrowDown}");
    await user.keyboard("{Enter}");

    expect(onRowAction).toHaveBeenCalledExactlyOnceWith(2);
  });

  it("shows the empty state when there is no row", () => {
    render(
      <DataTable label="Đầu sách" columns={COLUMNS} rows={[]} emptyState="Chưa có đầu sách" />,
    );

    expect(screen.getByText("Chưa có đầu sách")).toBeTruthy();
  });

  it("shows a spinner instead of the rows while loading", () => {
    render(<DataTable label="Đầu sách" columns={COLUMNS} rows={ROWS} isLoading />);

    expect(screen.getByRole("status").textContent).toBe("Đang tải dữ liệu");
    expect(screen.queryByText("Số đỏ")).toBeNull();
  });
});

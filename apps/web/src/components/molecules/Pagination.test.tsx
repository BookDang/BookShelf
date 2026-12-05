// @vitest-environment happy-dom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Pagination } from "./Pagination";

describe("Pagination", () => {
  it("moves to the next and the previous page from the keyboard", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(<Pagination page={3} pageCount={7} onPageChange={onPageChange} />);

    await user.tab();
    await user.keyboard("{Enter}");
    await user.tab();
    await user.keyboard("{Enter}");

    expect(onPageChange.mock.calls).toEqual([[2], [4]]);
    expect(screen.getByRole("navigation", { name: "Phân trang" }).textContent).toContain(
      "Trang 3 / 7",
    );
  });

  it("disables previous on the first page and next on the last", () => {
    const { rerender } = render(<Pagination page={1} pageCount={2} onPageChange={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Trang trước" }).hasAttribute("disabled")).toBe(true);

    rerender(<Pagination page={2} pageCount={2} onPageChange={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Trang sau" }).hasAttribute("disabled")).toBe(true);
  });

  it("draws nothing for a single page", () => {
    const { container } = render(<Pagination page={1} pageCount={1} onPageChange={vi.fn()} />);

    expect(container.innerHTML).toBe("");
  });
});

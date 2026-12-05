// @vitest-environment happy-dom
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Select } from "./Select";

const OPTIONS = [
  { id: "on_loan", label: "Đang mượn" },
  { id: "overdue", label: "Quá hạn" },
  { id: "returned", label: "Đã trả" },
];

describe("Select", () => {
  it("opens its list from the keyboard", async () => {
    const user = userEvent.setup();
    render(<Select label="Trạng thái" options={OPTIONS} />);

    await user.tab();
    await user.keyboard("{ArrowDown}");

    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
      "Đang mượn",
      "Quá hạn",
      "Đã trả",
    ]);
  });

  it("moves through the open list with the arrows and picks with Enter", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Select label="Trạng thái" options={OPTIONS} onChange={onChange} />);

    await user.tab();
    await user.keyboard("{ArrowDown}");
    await waitFor(() => {
      expect(document.activeElement?.textContent).toBe("Đang mượn");
    });
    await user.keyboard("{ArrowDown}{Enter}");

    expect(onChange).toHaveBeenCalledExactlyOnceWith("overdue");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("picks an option by typing its first letters", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Select label="Trạng thái" options={OPTIONS} onChange={onChange} />);

    await user.tab();
    await user.keyboard("Qu");

    expect(onChange).toHaveBeenCalledWith("overdue");
    expect(screen.getByRole("button", { name: /Quá hạn/ })).toBeTruthy();
  });

  it("closes with Escape without changing the value", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Select label="Trạng thái" options={OPTIONS} defaultValue="returned" onChange={onChange} />,
    );

    await user.tab();
    await user.keyboard("{Enter}");
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("listbox")).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("names the trigger with its label and shows the error", () => {
    render(<Select label="Trạng thái" options={OPTIONS} errorMessage="Vui lòng chọn trạng thái" />);

    const trigger = screen.getByRole("button", { name: /Trạng thái/ });
    expect(trigger).toBeTruthy();
    expect(screen.getByText("Vui lòng chọn trạng thái")).toBeTruthy();
  });
});

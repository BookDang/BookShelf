// @vitest-environment happy-dom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { findCurrentItem, StaffSidebar } from "./StaffSidebar";

const ITEMS = [
  { href: "/staff", label: "Trang chủ" },
  { href: "/staff/loans", label: "Phiếu mượn" },
  { href: "/staff/loans-archive", label: "Lưu trữ" },
];

describe("findCurrentItem", () => {
  it.each([
    ["/staff", "Trang chủ"],
    ["/staff/loans", "Phiếu mượn"],
    ["/staff/loans/5", "Phiếu mượn"],
    ["/staff/loans-archive", "Lưu trữ"],
    ["/staff/members", "Trang chủ"],
  ])("picks the longest matching item for %s", (path, label) => {
    expect(findCurrentItem(ITEMS, path)?.label).toBe(label);
  });

  it("finds nothing outside the menu", () => {
    expect(findCurrentItem(ITEMS, "/login")).toBeUndefined();
  });
});

describe("StaffSidebar", () => {
  it("marks only the current page for screen readers", () => {
    render(<StaffSidebar items={ITEMS} currentPath="/staff/loans/5" />);

    const current = screen
      .getAllByRole("link")
      .filter((link) => link.getAttribute("aria-current") === "page");
    expect(current.map((link) => link.textContent)).toEqual(["Phiếu mượn"]);
  });

  it("is reached item by item with Tab", async () => {
    const user = userEvent.setup();
    render(<StaffSidebar items={ITEMS} currentPath="/staff" />);

    await user.tab();
    await user.tab();

    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Phiếu mượn" }));
    expect(screen.getByRole("navigation", { name: "Menu nhân viên" })).toBeTruthy();
  });
});

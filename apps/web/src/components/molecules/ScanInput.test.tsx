// @vitest-environment happy-dom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ScanInput } from "./ScanInput";

function setup() {
  const user = userEvent.setup();
  const onScan = vi.fn();
  render(<ScanInput label="Mã bản sách" onScan={onScan} />);
  const input = screen.getByRole("searchbox", { name: "Mã bản sách" });
  return { user, onScan, input: input as HTMLInputElement };
}

describe("ScanInput", () => {
  it("has the cursor from the start (CON-04)", () => {
    const { input } = setup();

    expect(document.activeElement).toBe(input);
  });

  it("hands over the trimmed code on Enter, empties itself and keeps the cursor", async () => {
    const { user, onScan, input } = setup();

    await user.keyboard("  BS-000123 {Enter}");

    expect(onScan).toHaveBeenCalledExactlyOnceWith("BS-000123");
    expect(input.value).toBe("");
    expect(document.activeElement).toBe(input);
  });

  it("takes several scans in a row", async () => {
    const { user, onScan } = setup();

    await user.keyboard("BS-1{Enter}BS-2{Enter}");

    expect(onScan.mock.calls).toEqual([["BS-1"], ["BS-2"]]);
  });

  it("ignores Enter on a blank field", async () => {
    const { user, onScan } = setup();

    await user.keyboard("   {Enter}");

    expect(onScan).not.toHaveBeenCalled();
  });

  it("clears the field on Escape", async () => {
    const { user, onScan, input } = setup();

    await user.keyboard("BS-9{Escape}");

    expect(input.value).toBe("");
    expect(onScan).not.toHaveBeenCalled();
  });
});

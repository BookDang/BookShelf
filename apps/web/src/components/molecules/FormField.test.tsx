// @vitest-environment happy-dom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";

import { FormField } from "./FormField";

describe("FormField", () => {
  it("links the label, so Tab reaches the field by its name, and reports typing", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<FormField label="Email" onChange={onChange} />);

    await user.tab();
    const input = screen.getByRole("textbox", { name: "Email" });
    expect(document.activeElement).toBe(input);
    await user.keyboard("an");

    expect(onChange).toHaveBeenLastCalledWith("an");
  });

  it("marks the field invalid and reads the error with it (NFR-07-03)", () => {
    render(
      <FormField
        label="Email"
        description="Dùng để nhận thư nhắc hạn"
        errorMessage="Email không đúng định dạng"
      />,
    );

    const input = screen.getByRole("textbox", { name: "Email" });
    expect(input.getAttribute("aria-invalid")).toBe("true");
    const describedBy = (input.getAttribute("aria-describedby") ?? "").split(" ");
    const descriptions = describedBy.map((id) => document.getElementById(id)?.textContent);
    expect(descriptions).toContain("Email không đúng định dạng");
    expect(descriptions).toContain("Dùng để nhận thư nhắc hạn");
  });

  it("is valid without an error message", () => {
    render(<FormField label="Email" />);

    expect(screen.getByRole("textbox").getAttribute("aria-invalid")).toBeNull();
  });

  it("gives the input element to inputRef, so a form can focus it", () => {
    const ref = createRef<HTMLInputElement>();
    render(<FormField label="Email" inputRef={ref} />);

    expect(ref.current).toBe(screen.getByRole("textbox"));
  });
});

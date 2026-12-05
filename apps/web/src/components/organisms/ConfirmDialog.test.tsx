// @vitest-environment happy-dom
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ConfirmDialog } from "./ConfirmDialog";

async function setup(props: { isPending?: boolean; errorMessage?: string } = {}) {
  const user = userEvent.setup();
  const onOpenChange = vi.fn();
  const onConfirm = vi.fn();
  render(
    <ConfirmDialog
      isOpen
      onOpenChange={onOpenChange}
      onConfirm={onConfirm}
      title="Hủy phiếu mượn?"
      confirmLabel="Hủy phiếu"
      cancelLabel="Giữ phiếu"
      {...props}
    >
      Không thể hoàn tác.
    </ConfirmDialog>,
  );
  // React Aria moves the focus into the dialog after it mounts; a disabled
  // cancel button cannot take it, so the dialog itself does
  const target = props.isPending
    ? screen.getByRole("alertdialog")
    : screen.getByRole("button", { name: "Giữ phiếu" });
  await waitFor(() => {
    expect(document.activeElement).toBe(target);
  });
  return { user, onOpenChange, onConfirm };
}

describe("ConfirmDialog", () => {
  it("is an alert dialog named by its title, with the focus on cancel", async () => {
    await setup();

    expect(screen.getByRole("alertdialog", { name: "Hủy phiếu mượn?" })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Giữ phiếu" }));
  });

  it("confirms with Tab and Enter", async () => {
    const { user, onConfirm } = await setup();

    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Hủy phiếu" }));
    await user.keyboard("{Enter}");

    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it("closes on Escape and on cancel", async () => {
    const { user, onOpenChange, onConfirm } = await setup();

    await user.keyboard("{Escape}");
    await user.keyboard("{Enter}");

    expect(onOpenChange.mock.calls).toEqual([[false], [false]]);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("keeps the focus inside the dialog", async () => {
    const { user } = await setup();

    await user.tab();
    await user.tab();

    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Giữ phiếu" }));
  });

  it("cannot be closed with Escape while the action runs", async () => {
    const { user, onOpenChange } = await setup({ isPending: true });

    await user.keyboard("{Escape}");

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("announces the error of the last attempt", async () => {
    await setup({ errorMessage: "Không kết nối được máy chủ" });

    expect(screen.getByRole("alert").textContent).toBe("Không kết nối được máy chủ");
  });
});

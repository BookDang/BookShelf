// @vitest-environment happy-dom
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { CLIENT_ERROR_CODE } from "@bookshelf/shared";

import { ApiError } from "@/lib/api";

import { showErrorToast, showToast, Toaster, toastQueue } from "./Toaster";

afterEach(() => {
  act(() => {
    toastQueue.clear();
  });
});

describe("Toaster", () => {
  it("shows a message in a named region and closes it from the keyboard", async () => {
    const user = userEvent.setup();
    render(<Toaster />);

    act(() => {
      showToast("Đã lưu thay đổi", "success");
    });

    expect(screen.getByRole("region", { name: "Thông báo" })).toBeTruthy();
    expect(screen.getByText("Đã lưu thay đổi")).toBeTruthy();
    // In a browser F6 also jumps to the region; Tab reaches the close button too
    const close = screen.getByRole("button", { name: "Đóng thông báo" });
    for (let step = 0; step < 3 && document.activeElement !== close; step += 1) await user.tab();
    expect(document.activeElement).toBe(close);
    await user.keyboard("{Enter}");

    expect(screen.queryByText("Đã lưu thay đổi")).toBeNull();
  });

  it("turns an error into its Vietnamese sentence, never the technical text", () => {
    render(<Toaster />);

    act(() => {
      showErrorToast(
        new ApiError({
          kind: "network",
          code: CLIENT_ERROR_CODE.NETWORK_ERROR,
          message: "fetch failed",
        }),
      );
    });

    expect(screen.getByRole("region").textContent).not.toContain("fetch failed");
    expect(toastQueue.visibleToasts.map((toast) => toast.content.tone)).toEqual(["danger"]);
  });

  it("shows nothing for a cancelled request", () => {
    const key = showErrorToast(
      new ApiError({
        kind: "cancelled",
        code: CLIENT_ERROR_CODE.REQUEST_CANCELLED,
        message: "aborted",
      }),
    );

    expect(key).toBeNull();
    expect(toastQueue.visibleToasts).toEqual([]);
  });

  it("keeps an error until it is closed, and lets other messages time out", () => {
    showToast("Đã lưu", "success");
    showToast("Lỗi", "danger");

    expect(toastQueue.visibleToasts.map((toast) => toast.timeout)).toEqual([undefined, 8000]);
  });
});

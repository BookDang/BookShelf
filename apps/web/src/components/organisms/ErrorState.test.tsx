// @vitest-environment happy-dom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CLIENT_ERROR_CODE, ERROR_CODE } from "@bookshelf/shared";

import { ApiError } from "@/lib/api";

import { ErrorState } from "./ErrorState";

function httpError(status: number, code: string, message = "Câu của API"): ApiError {
  return new ApiError({
    kind: "http",
    status,
    code,
    message,
    path: "/api/loans",
    requestId: "req-1",
  });
}

describe("ErrorState", () => {
  it("offers retry for a network error and runs it from the keyboard", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(
      <ErrorState
        error={
          new ApiError({
            kind: "network",
            code: CLIENT_ERROR_CODE.NETWORK_ERROR,
            message: "fetch failed",
          })
        }
        onRetry={onRetry}
      />,
    );

    expect(screen.getByRole("alert").textContent).toContain("Không tải được dữ liệu");
    await user.tab();
    await user.keyboard("{Enter}");

    expect(onRetry).toHaveBeenCalledOnce();
  });

  it.each([
    [httpError(409, ERROR_CODE.VERSION_CONFLICT), "Tải lại dữ liệu"],
    [httpError(401, ERROR_CODE.UNAUTHENTICATED), "Đăng nhập lại"],
    [httpError(503, ERROR_CODE.UPSTREAM_UNAVAILABLE), "Thử lại"],
  ])("draws the button presentError chooses (%#)", (error, label) => {
    render(<ErrorState error={error} onRetry={vi.fn()} onReload={vi.fn()} onSignIn={vi.fn()} />);

    expect(screen.getByRole("button").textContent).toBe(label);
  });

  it("draws no button when the screen has no handler for the action", () => {
    render(<ErrorState error={httpError(500, ERROR_CODE.INTERNAL_ERROR)} />);

    expect(screen.queryByRole("button")).toBeNull();
  });

  it.each([
    [httpError(403, ERROR_CODE.FORBIDDEN), "Không có quyền truy cập"],
    [httpError(404, ERROR_CODE.NOT_FOUND), "Không tìm thấy"],
  ])("titles 403 and 404 and offers no action (%#)", (error, title) => {
    render(<ErrorState error={error} onRetry={vi.fn()} />);

    expect(screen.getByRole("heading").textContent).toBe(title);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("uses the screen's own sentence for a code it knows", () => {
    render(
      <ErrorState
        error={httpError(404, ERROR_CODE.NOT_FOUND)}
        messages={{ [ERROR_CODE.NOT_FOUND]: "Phiếu mượn không còn tồn tại" }}
      />,
    );

    expect(screen.getByText("Phiếu mượn không còn tồn tại")).toBeTruthy();
  });

  it("shows nothing for a cancelled request", () => {
    const { container } = render(
      <ErrorState
        error={
          new ApiError({
            kind: "cancelled",
            code: CLIENT_ERROR_CODE.REQUEST_CANCELLED,
            message: "aborted",
          })
        }
      />,
    );

    expect(container.innerHTML).toBe("");
  });

  it("never shows technical details (NFR-07-03)", () => {
    render(<ErrorState error={new TypeError("Cannot read properties of undefined")} />);

    expect(screen.getByRole("alert").textContent).not.toContain("undefined");
  });
});

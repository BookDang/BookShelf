// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CLIENT_ERROR_CODE, ERROR_CODE } from "@bookshelf/shared";

import { ApiError, type HttpRequest } from "@/lib/api";

import { authKeys } from "../api/auth.queries";
import { LoginScreen } from "./LoginScreen";

const { request, replace } = vi.hoisted(() => ({
  request: vi.fn<(request: HttpRequest<unknown>) => Promise<unknown>>(),
  replace: vi.fn<(path: string) => void>(),
}));

// The screen's SDK uses browserHttp; the test answers its calls instead of the API
vi.mock("@/lib/api/http.client", () => ({
  browserHttp: { request: (req: HttpRequest<unknown>) => request(req) },
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

const LIBRARIAN = { id: 3, email: "an@example.com", fullName: "Nguyễn Văn An", role: "LIBRARIAN" };

function renderScreen(next?: string) {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <LoginScreen next={next} />
    </QueryClientProvider>,
  );
  return { queryClient, user: userEvent.setup() };
}

function emailField() {
  return screen.getByRole("textbox", { name: /Email/ });
}

function passwordField() {
  return screen.getByLabelText(/Mật khẩu/);
}

async function fillAndSubmit(
  user: ReturnType<typeof userEvent.setup>,
  email: string,
  password: string,
) {
  await user.type(emailField(), email);
  await user.type(passwordField(), password);
  await user.keyboard("{Enter}");
}

function httpError(status: number, code: string, fieldErrors = [] as ApiError["fieldErrors"]) {
  return new ApiError({
    kind: "http",
    status,
    code,
    message: "Câu của API",
    fieldErrors,
    path: "/api/auth/login",
  });
}

beforeEach(() => {
  request.mockReset();
  replace.mockReset();
});

describe("LoginScreen", () => {
  it("signs in from the keyboard, sends the checked values and goes back to next", async () => {
    request.mockResolvedValue(LIBRARIAN);
    const { user, queryClient } = renderScreen("/staff/loans/5");

    await fillAndSubmit(user, "  An@Example.com ", "secret");

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/staff/loans/5");
    });
    expect(request.mock.calls[0]?.[0]).toMatchObject({
      method: "POST",
      path: "/api/auth/login",
      body: { email: "an@example.com", password: "secret" },
    });
    expect(queryClient.getQueryData(authKeys.currentUser())).toEqual(LIBRARIAN);
  });

  it("goes to the home of the role when next is in another area", async () => {
    request.mockResolvedValue({ ...LIBRARIAN, role: "MEMBER", fullName: null });
    const { user } = renderScreen("/staff/loans");

    await fillAndSubmit(user, "an@example.com", "secret");

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/");
    });
  });

  it("checks the fields with the shared schema before calling the API", async () => {
    const { user } = renderScreen();

    await user.type(emailField(), "an@");
    await user.keyboard("{Enter}");

    expect(await screen.findByText("Email không đúng định dạng")).toBeTruthy();
    expect(screen.getByText("Vui lòng nhập thông tin này")).toBeTruthy();
    expect(emailField().getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(emailField());
    expect(request).not.toHaveBeenCalled();
  });

  it("says a wrong email or password without telling which (FR section 4.2)", async () => {
    request.mockRejectedValue(httpError(401, ERROR_CODE.INVALID_CREDENTIALS));
    const { user } = renderScreen();

    await fillAndSubmit(user, "an@example.com", "wrong");

    expect((await screen.findByRole("alert")).textContent).toBe("Email hoặc mật khẩu không đúng");
    expect(emailField().getAttribute("aria-invalid")).toBeNull();
    expect(replace).not.toHaveBeenCalled();
  });

  it("shows the field errors of the API next to their field", async () => {
    request.mockRejectedValue(
      httpError(400, ERROR_CODE.VALIDATION_FAILED, [
        { field: "email", code: "INVALID_FORMAT", message: "Email không đúng định dạng" },
      ]),
    );
    const { user } = renderScreen();

    await fillAndSubmit(user, "an@example.com", "secret");

    await waitFor(() => {
      expect(emailField().getAttribute("aria-invalid")).toBe("true");
    });
    expect(screen.getByText("Email không đúng định dạng")).toBeTruthy();
  });

  it("shows a network error in Vietnamese and lets the user send again", async () => {
    request.mockRejectedValueOnce(
      new ApiError({
        kind: "network",
        code: CLIENT_ERROR_CODE.NETWORK_ERROR,
        message: "fetch failed",
      }),
    );
    request.mockResolvedValueOnce(LIBRARIAN);
    const { user } = renderScreen();

    await fillAndSubmit(user, "an@example.com", "secret");
    expect((await screen.findByRole("alert")).textContent).not.toContain("fetch failed");
    await user.click(screen.getByRole("button", { name: "Đăng nhập" }));

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/staff");
    });
  });
});

import { expect, test } from "@playwright/test";

// US-01-01 starts here: the sign-in page and the way back to the page that was
// asked for. Signing in itself is covered once the auth API exists (Sprint 1).
test.describe("sign-in page", () => {
  test("sends a visitor without a session to sign in, keeping the way back", async ({ page }) => {
    await page.goto("/staff/loans?page=2");

    await expect(page).toHaveURL("/login?next=%2Fstaff%2Floans%3Fpage%3D2");
    await expect(page.getByRole("heading", { level: 1, name: "Đăng nhập" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "vi");
    await expect(page).toHaveTitle("Đăng nhập · BookShelf");
  });

  test("checks the form from the keyboard, in Vietnamese, before calling the API", async ({
    page,
  }) => {
    const apiCalls: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("/api/")) apiCalls.push(request.url());
    });
    await page.goto("/login");
    const email = page.getByRole("textbox", { name: "Email" });

    await email.fill("an@");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");

    await expect(page.getByText("Email không đúng định dạng")).toBeVisible();
    await expect(page.getByText("Vui lòng nhập thông tin này")).toBeVisible();
    await expect(email).toBeFocused();
    await expect(email).toHaveAttribute("aria-invalid", "true");
    expect(apiCalls).toEqual([]);
  });

  test("starts with a skip link to the main content (NFR-08-02)", async ({ page }) => {
    await page.goto("/login");

    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: "Bỏ qua menu, tới nội dung chính" });
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeInViewport();
    await page.keyboard.press("Enter");

    await expect(page.locator("main")).toBeFocused();
  });
});

test("shows a Vietnamese page for an address that does not exist (NFR-03-04)", async ({
  page,
  context,
}) => {
  // Any session cookie gets past proxy.ts; the page does not ask the API
  await context.addCookies([{ name: "sid", value: "e2e", url: "http://127.0.0.1:3000" }]);

  const response = await page.goto("/khong-co-trang-nay");

  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "Không tìm thấy trang" })).toBeVisible();
});

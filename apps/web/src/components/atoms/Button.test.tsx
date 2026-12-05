// @vitest-environment happy-dom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Button } from "./Button";

describe("Button", () => {
  it.each(["{Enter}", " "])("runs onPress from the keyboard (%s)", async (key) => {
    const user = userEvent.setup();
    const onPress = vi.fn();
    render(<Button onPress={onPress}>Lưu</Button>);

    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Lưu" }));
    await user.keyboard(key);

    expect(onPress).toHaveBeenCalledOnce();
  });

  it("is skipped by Tab and ignores presses when disabled", async () => {
    const user = userEvent.setup();
    const onPress = vi.fn();
    render(
      <>
        <Button onPress={onPress} isDisabled>
          Lưu
        </Button>
        <Button>Hủy</Button>
      </>,
    );

    await user.tab();

    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Hủy" }));
    await user.click(screen.getByRole("button", { name: "Lưu" }));
    expect(onPress).not.toHaveBeenCalled();
  });

  it("keeps focus but ignores presses while pending, and says it is working", async () => {
    const user = userEvent.setup();
    const onPress = vi.fn();
    render(
      <Button onPress={onPress} isPending>
        Lưu
      </Button>,
    );

    await user.tab();
    await user.keyboard("{Enter}");

    expect(document.activeElement).toBe(screen.getByRole("button"));
    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByText("Đang xử lý")).toBeTruthy();
  });
});

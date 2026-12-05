import { describe, expect, it } from "vitest";

import { classNames } from "./class-names";

describe("classNames", () => {
  it("joins the classes that apply", () => {
    expect(classNames("a", false, "b", null, undefined, "c")).toBe("a b c");
  });

  it("returns an empty string when nothing applies", () => {
    expect(classNames(false, undefined)).toBe("");
  });
});

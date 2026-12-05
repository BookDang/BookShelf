import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

// Reads the colours straight from tokens.css, so the test checks what ships
const css = readFileSync(join(import.meta.dirname, "tokens.css"), "utf8");
const colours = new Map(
  [...css.matchAll(/--(color-[\w-]+):\s*(#[0-9a-f]{6});/gi)].map(([, name, hex]) => [
    name ?? "",
    hex ?? "",
  ]),
);

function colour(name: string): string {
  const hex = colours.get(name);
  if (!hex) throw new Error(`--${name} is not a 6-digit hex colour in tokens.css`);
  return hex;
}

// WCAG 2.2 relative luminance and contrast ratio
function luminance(hex: string): number {
  const channels = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
  const [r = 0, g = 0, b = 0] = channels.map((c) =>
    c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(foreground: string, background: string): number {
  const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
}

// Every text colour used on a background in the interface
const TEXT_PAIRS: [string, string][] = [
  ["color-text", "color-surface"],
  ["color-text", "color-surface-subtle"],
  ["color-text-muted", "color-surface"],
  ["color-text-muted", "color-surface-subtle"],
  ["color-primary", "color-surface"],
  ["color-primary", "color-surface-subtle"],
  ["color-primary-hover", "color-surface"],
  ["color-on-primary", "color-primary"],
  ["color-on-primary", "color-primary-hover"],
  ["color-danger", "color-surface"],
  ["color-on-danger", "color-danger"],
  ["color-on-danger", "color-danger-hover"],
  ["color-danger", "color-danger-surface"],
  ["color-success", "color-success-surface"],
  ["color-warning", "color-warning-surface"],
  ["color-info", "color-info-surface"],
  ["color-neutral", "color-neutral-surface"],
  ["color-text", "color-danger-surface"],
  ["color-text", "color-info-surface"],
  ["color-text", "color-success-surface"],
];

// Borders of inputs and the focus ring must stand out from the page
// (WCAG 1.4.11 non-text contrast, 3:1)
const NON_TEXT_PAIRS: [string, string][] = [
  ["color-border", "color-surface"],
  ["color-focus", "color-surface"],
  ["color-focus", "color-surface-subtle"],
];

describe("contrastRatio", () => {
  it("matches the WCAG reference values", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#ffffff", "#ffffff")).toBeCloseTo(1, 5);
    expect(contrastRatio("#767676", "#ffffff")).toBeCloseTo(4.54, 2);
  });
});

describe("tokens.css", () => {
  it.each(TEXT_PAIRS)("--%s on --%s reaches 4.5:1 (NFR-08-03)", (text, background) => {
    expect(contrastRatio(colour(text), colour(background))).toBeGreaterThanOrEqual(4.5);
  });

  it.each(NON_TEXT_PAIRS)("--%s on --%s reaches 3:1", (part, background) => {
    expect(contrastRatio(colour(part), colour(background))).toBeGreaterThanOrEqual(3);
  });
});

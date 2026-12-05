// @vitest-environment happy-dom
/// <reference types="vite/client" />
import { composeStories } from "@storybook/react";
import { render } from "@testing-library/react";
import axe from "axe-core";
import { type ComponentType, createElement } from "react";
import { describe, expect, it } from "vitest";

// Every story (components/ and features/*/components/) goes through axe, the
// engine of the Storybook a11y addon, so CI fails on a missing label or a
// wrong ARIA role (NFR-08, ADR-0005 section 4). Colour contrast needs a real browser layout; the
// colours are checked by styles/tokens.test.ts instead. The stories use
// nothing of Next.js, so the plain React renderer composes them.
const AXE_OPTIONS: axe.RunOptions = {
  rules: {
    "color-contrast": { enabled: false },
    // A story shows one component, not a whole page with landmarks
    region: { enabled: false },
  },
};

type StoryModule = Parameters<typeof composeStories>[0];
const modules = import.meta.glob<StoryModule>("./**/*.stories.tsx", { eager: true });

describe.each(Object.entries(modules))("%s", (_file, storyModule) => {
  // A composed story renders as a component; the glob does not know each
  // module's own types, so the type is given here
  const stories = Object.entries<ComponentType>(composeStories(storyModule));

  it.each(stories)("%s has no accessibility violations", async (_name, story) => {
    render(createElement(story));
    // Dialogs render in a portal, so the whole document is checked
    const { violations } = await axe.run(document.body, AXE_OPTIONS);
    const summary = violations.map(
      ({ id, nodes }) => `${id}: ${nodes.map((node) => node.target.join(" ")).join(", ")}`,
    );
    expect(summary).toEqual([]);
  });
});

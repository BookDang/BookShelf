import "../src/styles/globals.css";

import type { Preview } from "@storybook/nextjs-vite";

const preview: Preview = {
  parameters: {
    layout: "padded",
    // axe runs on every story; a violation is an error, not a warning (NFR-08)
    a11y: { test: "error" },
  },
};

export default preview;

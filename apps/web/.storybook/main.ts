import type { StorybookConfig } from "@storybook/nextjs-vite";

// Pattern library of the shared components (ADR-0005 section 4)
const config: StorybookConfig = {
  stories: ["../src/**/*.stories.tsx"],
  addons: ["@storybook/addon-a11y"],
  framework: { name: "@storybook/nextjs-vite", options: {} },
  core: { disableTelemetry: true },
};

export default config;

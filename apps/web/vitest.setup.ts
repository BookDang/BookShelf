import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Component tests render into one document; empty it after each test
afterEach(() => {
  cleanup();
});

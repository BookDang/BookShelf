import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// happy-dom 21: `document instanceof Document` is false, because its document
// is an HTMLDocument that does not extend the Document class on window. React
// Aria makes this check to tell whether the focus is inside a dialog or a list,
// so without the fix focus moves in tests as it never does in a browser.
if (typeof document !== "undefined" && !(document instanceof Document)) {
  const isDocument = Function.prototype[Symbol.hasInstance].bind(Document);
  Object.defineProperty(Document, Symbol.hasInstance, {
    value: (value: unknown) => value === document || isDocument(value),
  });
}

// Component tests render into one document; empty it after each test
afterEach(() => {
  cleanup();
});

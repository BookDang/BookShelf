import { useQueryClient } from "@tanstack/react-query";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { QueryProvider } from "./QueryProvider";

function StaleTime() {
  const staleTime = useQueryClient().getDefaultOptions().queries?.staleTime;
  return <span>{String(staleTime)}</span>;
}

describe("QueryProvider", () => {
  it("gives its children the browser QueryClient", () => {
    const html = renderToString(
      <QueryProvider>
        <StaleTime />
      </QueryProvider>,
    );

    expect(html).toBe("<span>30000</span>");
  });
});

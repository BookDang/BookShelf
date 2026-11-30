import { afterEach, describe, expect, it, vi } from "vitest";

import { AppLogger } from "@/common/logging/app.logger.js";
import { runWithRequestContext } from "@/common/logging/request-context.middleware.js";

const REQUEST_ID = "0b8f6a2e-1d5c-4f7a-9a36-2a4d1f0c9e11";

// Captures what the logger writes and parses each line as JSON
function captureStdout(): () => Record<string, unknown>[] {
  const spy = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
  return () =>
    spy.mock.calls.map(([chunk]) => JSON.parse(String(chunk)) as Record<string, unknown>);
}

describe("AppLogger (NFR-09-01, NFR-09-02)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("writes one JSON object per line with time, level and message", () => {
    const lines = captureStdout();
    new AppLogger().log("started", "Bootstrap");
    expect(lines()).toEqual([
      expect.objectContaining({
        level: "log",
        message: "started",
        context: "Bootstrap",
        timestamp: expect.any(Number) as number,
      }),
    ]);
  });

  it("adds the request id and account of the current request", () => {
    const lines = captureStdout();
    runWithRequestContext({ requestId: REQUEST_ID, accountId: 7 }, () => {
      new AppLogger().log("in a request");
    });
    expect(lines()[0]).toMatchObject({ requestId: REQUEST_ID, accountId: 7 });
  });

  it("masks secrets in logged objects", () => {
    const lines = captureStdout();
    new AppLogger().log({ email: "an@example.com", password: "p4ssword", cookie: "sid=abc" });
    const line = JSON.stringify(lines()[0]);
    expect(line).toContain("an@example.com");
    expect(line).not.toContain("p4ssword");
    expect(line).not.toContain("sid=abc");
  });
});

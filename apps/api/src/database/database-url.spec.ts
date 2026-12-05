import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, describe, expect, it } from "vitest";

import { resolveDatabaseUrl } from "@/database/database-url.js";

describe("resolveDatabaseUrl", () => {
  const folder = mkdtempSync(join(tmpdir(), "bookshelf-database-url-"));
  afterAll(() => rmSync(folder, { recursive: true, force: true }));

  function passwordFile(content: string): string {
    const path = join(folder, `password-${Math.random().toString(36).slice(2)}`);
    writeFileSync(path, content);
    return path;
  }

  it("keeps the URL as it is without a password file (apps/api/.env)", () => {
    const url = "postgres://bookshelf_app:app@127.0.0.1:5432/bookshelf";

    expect(resolveDatabaseUrl(url, undefined, "DATABASE_URL")).toBe(url);
    expect(resolveDatabaseUrl(url, "", "DATABASE_URL")).toBe(url);
  });

  it("adds the password from the file, without the final newline", () => {
    const url = resolveDatabaseUrl(
      "postgres://bookshelf_app@postgres:5432/bookshelf",
      passwordFile("app\n"),
      "DATABASE_URL",
    );

    expect(url).toBe("postgres://bookshelf_app:app@postgres:5432/bookshelf");
  });

  it("percent-encodes special characters of the password", () => {
    const url = resolveDatabaseUrl(
      "postgres://bookshelf_app@postgres:5432/bookshelf",
      passwordFile("p@ss:w/rd#1"),
      "DATABASE_URL",
    );

    expect(url).toBe("postgres://bookshelf_app:p%40ss%3Aw%2Frd%231@postgres:5432/bookshelf");
    expect(decodeURIComponent(new URL(url).password)).toBe("p@ss:w/rd#1");
  });

  it("refuses a URL that already has a password, so only one source is used", () => {
    expect(() =>
      resolveDatabaseUrl(
        "postgres://bookshelf_app:app@postgres:5432/bookshelf",
        passwordFile("other"),
        "DATABASE_URL",
      ),
    ).toThrow("DATABASE_URL already has a password");
  });

  it("refuses an empty password file", () => {
    expect(() =>
      resolveDatabaseUrl(
        "postgres://bookshelf_migrator@postgres:5432/bookshelf",
        passwordFile("\n"),
        "DATABASE_MIGRATOR_URL",
      ),
    ).toThrow("The password file of DATABASE_MIGRATOR_URL is empty");
  });

  it("fails when the password file is missing", () => {
    expect(() =>
      resolveDatabaseUrl(
        "postgres://bookshelf_app@postgres:5432/bookshelf",
        join(folder, "missing"),
        "DATABASE_URL",
      ),
    ).toThrow(/ENOENT/);
  });
});

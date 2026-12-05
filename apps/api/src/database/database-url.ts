import { readFileSync } from "node:fs";

// Adds the password to a connection URL that has none. In the Docker setup
// the password arrives as a file (a Compose secret rendered by OpenBao Agent,
// docs/development/local-setup.md), so it never sits in an environment
// variable. Without a file, the URL is used as it is (apps/api/.env).
export function resolveDatabaseUrl(
  url: string,
  passwordFile: string | undefined,
  urlVariable: string,
): string {
  if (!passwordFile) {
    return url;
  }

  const parsed = new URL(url);
  if (parsed.password) {
    throw new Error(
      `${urlVariable} already has a password; remove it or the password file setting`,
    );
  }

  // Files usually end with a newline that is not part of the password
  const password = readFileSync(passwordFile, "utf8").replace(/\r?\n$/, "");
  if (!password) {
    throw new Error(`The password file of ${urlVariable} is empty: ${passwordFile}`);
  }

  // The URL setter percent-encodes characters such as @ : / #
  parsed.password = password;
  return parsed.toString();
}

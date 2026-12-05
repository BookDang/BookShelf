// Starts the built web app the way the servers run it (infra/docker/app.Dockerfile):
// the standalone output of Next.js next to its static files
import { cpSync, existsSync } from "node:fs";

const web = new URL("../apps/web/", import.meta.url);
const standalone = new URL(".next/standalone/apps/web/", web);

cpSync(new URL(".next/static", web), new URL(".next/static", standalone), { recursive: true });
if (existsSync(new URL("public", web))) {
  cpSync(new URL("public", web), new URL("public", standalone), { recursive: true });
}

process.env.HOSTNAME = "127.0.0.1";
process.env.PORT = "3000";
await import(new URL("server.js", standalone).href);

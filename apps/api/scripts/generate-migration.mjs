// Usage: pnpm migration:generate <NameInPascalCase>
// Builds the app, lets the TypeORM CLI generate a migration from the entities,
// then formats it with Prettier so it passes the CI format check.
// Read and edit the result before committing (ADR-0002, convention 2).
import { execSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";

const MIGRATIONS_DIR = "src/database/migrations";
const name = process.argv[2];

if (!name || !/^[A-Z][A-Za-z0-9]*$/.test(name)) {
  console.error("Usage: pnpm migration:generate <NameInPascalCase>, e.g. CreateAccounts");
  process.exit(1);
}

const listMigrations = () => (existsSync(MIGRATIONS_DIR) ? readdirSync(MIGRATIONS_DIR) : []);
const before = new Set(listMigrations());

run("nest build");
run(
  `typeorm -d dist/database/data-source.js migration:generate --pretty ${MIGRATIONS_DIR}/${name}`,
);

const created = listMigrations().filter((file) => !before.has(file));
if (created.length > 0) {
  run(`prettier --write ${created.map((file) => `${MIGRATIONS_DIR}/${file}`).join(" ")}`);
}

function run(command) {
  try {
    execSync(command, { stdio: "inherit" });
  } catch (error) {
    // The CLI has already printed the reason, e.g. "No changes in database schema were found"
    process.exit(typeof error.status === "number" ? error.status : 1);
  }
}

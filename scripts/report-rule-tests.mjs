// Which Business Rules have an automated test (NFR-06-01, docs/testing/test-plan.md
// section 4). A test names the rule it checks in its title, e.g.
// it("BR-05-05: refuses a loan over the limit", ...). This script lists the rules
// of docs/requirements/business-rules.md and looks for their ids in test files.
//
//   node scripts/report-rule-tests.mjs           report only
//   node scripts/report-rule-tests.mjs --check   also fail when a required rule has no test
import { globSync, readFileSync } from "node:fs";

// NFR-06-01 requires these groups; the Definition of Done asks for every rule
const REQUIRED_GROUPS = ["BR-03", "BR-05", "BR-06"];
const TEST_FILES = [
  "apps/*/src/**/*.{spec,test}.{ts,tsx}",
  "packages/*/src/**/*.test.ts",
  "e2e/tests/**/*.spec.ts",
];
const RULE_ID = /\bBR-\d{2}-\d{2}\b/g;

const rulesText = readFileSync("docs/requirements/business-rules.md", "utf8");
const rules = [...new Set(rulesText.match(/^\| (BR-\d{2}-\d{2}) \|/gm) ?? [])].map((row) =>
  row.slice(2, -2),
);

const tested = new Set();
for (const file of TEST_FILES.flatMap((pattern) => globSync(pattern))) {
  for (const id of readFileSync(file, "utf8").match(RULE_ID) ?? []) tested.add(id);
}

const groups = Map.groupBy(rules, (id) => id.slice(0, 5));
let missingRequired = 0;
console.log("Group   Tested  Required  Rules without a test");
for (const [group, ids] of groups) {
  const missing = ids.filter((id) => !tested.has(id));
  const isRequired = REQUIRED_GROUPS.includes(group);
  if (isRequired) missingRequired += missing.length;
  console.log(
    `${group}   ${String(ids.length - missing.length).padStart(2)}/${String(ids.length).padEnd(2)}   ${isRequired ? "yes" : "no "}       ${missing.join(", ")}`,
  );
}

if (process.argv.includes("--check") && missingRequired > 0) {
  console.error(
    `\n${missingRequired} rule(s) of ${REQUIRED_GROUPS.join(", ")} have no test (NFR-06-01).`,
  );
  process.exitCode = 1;
}

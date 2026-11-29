// Builds the expression of a CHECK constraint that lists the allowed values of a
// status column from the same constants the code uses (database.md DB3)
export function isOneOf(column: string, values: Record<string, string>): string {
  const list = Object.values(values)
    .map((value) => `'${value.replaceAll("'", "''")}'`)
    .join(", ");
  return `"${column}" IN (${list})`;
}

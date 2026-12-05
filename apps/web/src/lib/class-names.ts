// Joins the CSS Module classes that apply; false, null and undefined are skipped
export function classNames(...names: (string | false | null | undefined)[]): string {
  return names.filter(Boolean).join(" ");
}

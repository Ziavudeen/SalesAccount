// Table search and sorting (TBL-2, TBL-4).

import { STAGES, STATUSES, type Stage, type Status } from "./stages";

export type SortKind = "text" | "number" | "date" | "stage" | "status";
export type SortValue = string | number;

/** An empty value is `undefined`, which the table always puts last (TBL-4). */
export function sortValue(value: string | number | null | undefined): SortValue | undefined {
  if (value === null || value === undefined) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  return value;
}

const collator = new Intl.Collator("en-US", { sensitivity: "base", numeric: true });

/** Ascending comparators for non-empty values. The table reverses them for descending. */
export const COMPARATORS: Record<SortKind, (a: SortValue, b: SortValue) => number> = {
  text: (a, b) => collator.compare(String(a), String(b)),
  number: (a, b) => Number(a) - Number(b),
  // Days as "YYYY-MM-DD" and times as ISO strings sort as plain strings.
  date: (a, b) => (a < b ? -1 : a > b ? 1 : 0),
  stage: (a, b) => STAGES.indexOf(a as Stage) - STAGES.indexOf(b as Stage),
  status: (a, b) => STATUSES.indexOf(a as Status) - STATUSES.indexOf(b as Status),
};

/**
 * Sorts a copy of the rows: empty values last whichever the direction, and
 * equal values kept in their original order.
 */
export function sortRows<T>(
  rows: readonly T[],
  value: (row: T) => string | number | null | undefined,
  kind: SortKind,
  desc = false,
): T[] {
  const compare = COMPARATORS[kind];
  return rows
    .map((row, index) => ({ row, index, value: sortValue(value(row)) }))
    .sort((a, b) => {
      if (a.value === undefined || b.value === undefined) {
        if (a.value === b.value) return a.index - b.index;
        return a.value === undefined ? 1 : -1;
      }
      const order = compare(a.value, b.value) * (desc ? -1 : 1);
      return order !== 0 ? order : a.index - b.index;
    })
    .map(({ row }) => row);
}

/** Search text, trimmed and in lower case. Empty means no search. */
export function normalizeSearch(query: string): string {
  return query.trim().toLocaleLowerCase("en-US");
}

/** TBL-2: true when any of the values contains the search, ignoring capitals. */
export function matchesSearch(values: readonly (string | number | null | undefined)[], query: string): boolean {
  const needle = normalizeSearch(query);
  if (needle === "") return true;
  return values.some((value) => value != null && String(value).toLocaleLowerCase("en-US").includes(needle));
}

// An edit sends only the fields that changed (spec 2.7).

type Plain = string | number | boolean | null | undefined;

/** Blank text and a missing value both mean "empty". */
function normal(value: Plain): Plain {
  if (value === undefined) return null;
  if (typeof value === "string" && value.trim() === "") return null;
  return value;
}

/**
 * The fields of `edited` whose value differs from `original`, with their new
 * values. Fields missing from `edited` are left alone.
 */
export function changedFields<T extends Record<string, Plain>>(
  original: { readonly [K in keyof T]?: Plain },
  edited: T,
): Partial<T> {
  const changes: Partial<T> = {};
  for (const key of Object.keys(edited) as (keyof T)[]) {
    if (normal(edited[key]) !== normal(original[key])) {
      changes[key] = edited[key];
    }
  }
  return changes;
}

export function hasChanges(changes: object): boolean {
  return Object.keys(changes).length > 0;
}

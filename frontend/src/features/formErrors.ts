import { ApiError, failureMessage } from "@/api/client";

/**
 * Shows an API refusal on the field it's about, when there is one: a broken
 * rule (409) by its code, or a refused field (422) by its name. Returns the
 * message for the whole form otherwise, such as "Couldn't save the deal. …".
 */
export function applyApiError<F extends string>(
  error: unknown,
  setError: (name: F, error: { message: string }) => void,
  fields: readonly F[],
  codes: Readonly<Record<string, F>>,
  action: string,
): string {
  if (error instanceof ApiError) {
    if (error.status === 409 && error.code && error.detail && error.code in codes) {
      setError(codes[error.code], { message: error.detail });
      return "";
    }
    if (error.status === 422) {
      const known = Object.entries(error.fields).filter(([name]) => (fields as readonly string[]).includes(name));
      for (const [name, message] of known) setError(name as F, { message });
      if (known.length > 0) return "";
    }
  }
  return failureMessage(error, action);
}

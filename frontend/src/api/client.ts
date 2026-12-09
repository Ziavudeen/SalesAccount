// The fetch client: JSON in and out, and every failure as an ApiError.

export class ApiError extends Error {
  /** The HTTP status, or 0 when Accountable couldn't be reached at all. */
  readonly status: number;
  /** The API's own message, when it sent one. */
  readonly detail: string | null;
  /** The rule that was broken, for a 409, such as "organization_has_deals". */
  readonly code: string | null;
  /** For a 422, the fields that were refused, by name. */
  readonly fields: Record<string, string>;

  constructor(status: number, detail: string | null, code: string | null = null, fields: Record<string, string> = {}) {
    super(detail ?? `Request failed with status ${status}`);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
    this.code = code;
    this.fields = fields;
  }

  get isNotFound(): boolean {
    return this.status === 404;
  }
}

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

type ValidationIssue = { loc?: (string | number)[]; msg?: string };

/** FastAPI's 422 lists each refused field; turn that into field name → message. */
function fieldMessages(detail: unknown): Record<string, string> {
  if (!Array.isArray(detail)) return {};
  const fields: Record<string, string> = {};
  for (const issue of detail as ValidationIssue[]) {
    const name = issue.loc?.filter((part) => part !== "body").join(".");
    if (name && issue.msg && !(name in fields)) fields[name] = issue.msg.replace(/^Value error, /, "");
  }
  return fields;
}

async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? { Accept: "application/json" } : { Accept: "application/json", "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, null);
  }

  if (response.status === 204) return undefined as T;

  let data: unknown = null;
  const text = await response.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const reply = (data ?? {}) as { detail?: unknown; code?: unknown };
    const detail = typeof reply.detail === "string" ? reply.detail : null;
    const code = typeof reply.code === "string" ? reply.code : null;
    throw new ApiError(response.status, detail, code, fieldMessages(reply.detail));
  }
  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body ?? {}),
  put: <T>(path: string, body: unknown) => request<T>("PUT", path, body),
  patch: <T>(path: string, body: unknown) => request<T>("PATCH", path, body),
  delete: (path: string) => request<void>("DELETE", path),
};

/**
 * The message for a failed request (spec 2.8): the API's own words for a
 * broken rule, otherwise "Couldn't save the deal. Check that Accountable is
 * still running, then try again."
 */
export function failureMessage(error: unknown, action: string): string {
  if (error instanceof ApiError && error.status === 409 && error.detail) return error.detail;
  return `Couldn't ${action}. Check that Accountable is still running, then try again.`;
}

# Coding Standards (STANDARDS.md)

This document defines the mandatory coding standards and verification workflows for this repository: the Python backend in `backend/`, the TypeScript and React frontend in `frontend/`, and the tests. All generated and modified code MUST adhere to these rules. `docs/spec.md` says what the code does; this file says how it's written.

## 1. General
* **Scope:** Build what `docs/spec.md` and the change's own `plan.md` say, and nothing more. Keep a change focused: no unrelated refactors, renames or reformatting.
* **Libraries First:** Prefer a popular, well-supported library to custom code (`docs/TECH_STACK.md`). Add backend dependencies with `uv add` and frontend ones with `npm install --workspace frontend`.
* **No Dead Code:** NEVER leave commented-out code, unused imports, unused variables or unused files.
* **Small Functions:** Keep functions short and single-purpose. Split one that does several things.
* **Secrets:** NEVER hardcode API keys, tokens, or credentials. Load them from environment variables; local ones go in `.env`, which is git-ignored. NEVER commit `.env`.
* **Personal Data:** Sample and test data are made up, with emails and websites on the reserved `.example` domain. NEVER put real people's data in code, tests or fixtures.

## 2. Python: Environment & Tooling
* **Python Version:** Python 3.12, as pinned in `pyproject.toml` (`>=3.12,<3.13`). Use 3.12 features and syntax, and nothing that needs 3.13.
* **Package Manager:** Use `uv` for dependency management and execution. NEVER use `pip` directly.
* **Commands:** Prefix all Python executions with `uv run` (e.g., `uv run pytest`), or use the npm scripts (`npm run test:backend`, `npm run seed`).
* **Format, Lint & Types:** Python is formatted and linted with Ruff and type-checked with mypy. Neither is installed yet: until they are, keep to their rules by hand.

## 3. Python: Type Hints & Data Modeling
* **Strict Typing:** All function parameters and return types MUST have explicit type annotations.
* **Modern Syntax:** Use built-in generic types (`list[str]`, `dict[str, Any]`) and union operators (`str | None`) instead of `typing.List`, `typing.Dict`, or `typing.Optional`.
* **Avoid `Any`:** NEVER use `Any`, except for raw input before it's validated (a Pydantic validator's input) or when interfacing with untyped third-party libraries.
* **Data Structures:** Use `Pydantic` (`BaseModel`) for API request and reply models, in `backend/schemas.py`. Request models refuse unknown fields. Use `@dataclass(slots=True)` for internal structured state, with `frozen=True` too when it shouldn't change.
* **Money:** Whole US dollars as `int`. NEVER use `float` for money.
* **Dates & Times:** Close dates and follow-up dates are `date`; times are timezone-aware `datetime` in UTC. Get today and now from `backend.clock` (`clock.today()`, `clock.now()`). NEVER call `date.today()` or `datetime.now()` directly: the tests fix the date through the clock.

## 4. Python: Structure & Idioms
* **Layers:** Routers are thin: check the request, call the service, reply. Services own the rules, inside one transaction per request. `backend/rules.py` holds pure functions and never touches the database.
* **Database:** Query with SQLAlchemy Core expressions. NEVER write raw SQL strings in queries. Keep the SQL portable, with no SQLite-only functions, so it can move to Postgres. Make one or two queries per request, NEVER one per row. A rule the database can enforce (a foreign key, a CHECK, a unique index) is enforced there as well as in the service.
* **Service Errors:** Services raise `NotFound("Deal")` or `RuleBroken(code, detail)` from `backend/errors.py`, which become 404 and 409 replies. The `code` is `snake_case`; the `detail` is a plain sentence the user can read (spec 2.10).
* **Formatting:** Follow PEP 8 with an 88-character line limit (enforced by Ruff).
* **Naming Conventions:**
  * `snake_case` for functions, methods, variables, and modules.
  * `PascalCase` for classes and type aliases.
  * `UPPER_SNAKE_CASE` for module-level constants.
* **File Paths:** MUST use `pathlib.Path` instead of `os.path` string manipulation.
* **String Formatting:** MUST use f-strings. Avoid `%` formatting and `.format()`.
* **Resource Management:** MUST use context managers (`with` or `async with`) for file I/O, network sessions, and database connections.
* **Defaults:** NEVER use mutable default arguments (e.g., `def func(items: list = []):`).

## 5. Python: Error Handling & Logging
* **Specific Exceptions:** Catch specific exceptions. NEVER use bare `except:` or broad `except Exception:` without re-raising or logging at a clear system boundary.
* **Exception Chaining:** When raising inside an `except` block, preserve the stack trace with `raise CustomError("message") from exc`.
* **Logging:** Use the standard `logging` module. NEVER leave `print()` statements in production code. The one exception is a command-line script's output to the person running it, such as the summary `npm run seed` prints.

## 6. TypeScript & React
* **Strict TypeScript:** Keep `strict` on, as `frontend/tsconfig.json` has it. NEVER use `any`, `@ts-ignore` or `@ts-expect-error`: type unknown input as `unknown` and narrow it. The API's reply types live in `src/api/types.ts`.
* **Components:** Function components and hooks only. A component's file is named after it in `PascalCase` (`DealCard.tsx`); hooks start with `use`; other modules are `camelCase` (`format.ts`).
* **Imports:** Use the `@/` alias to import from another top-level folder of `src/` (`@/api/...`, `@/lib/...`, `@/components/...`).
* **Server Data:** Only through the TanStack Query hooks and query options in `src/api/`. Components NEVER call `fetch`. After a change, refresh what it affects with `refreshAfterChange` (`src/api/refresh.ts`).
* **Logic:** Keep pure logic (figures, sorting, wording, the board's moves) in `src/lib/` or a feature's `shape.ts`, tested on its own. Components display.
* **Forms:** React Hook Form with a Zod schema in the feature's `schema.ts`, matching the backend's field rules (spec 1.1). An edit sends only the fields that changed (`lib/diff.ts`).
* **Days:** Parse every bare day string (`YYYY-MM-DD`) with `lib/dates.ts`. NEVER use `new Date("2026-12-10")`: it reads the day as midnight UTC, which is the day before in the Americas.
* **Words & Numbers:** Format money, percentages and dates with `lib/format.ts`. Words follow spec 2.10: short, sentence case, no exclamation marks.
* **Styling:** Tailwind classes with the brand's tokens only (`src/styles/theme.css`, spec 2.9). NEVER use a color outside the brand; where a chart or SVG needs a raw value, use the token's value. Use inline `style` only for values computed at runtime, such as a width. Load the `brand` skill for any UI work.
* **Accessibility:** Every control can be reached and used with the keyboard and shows the focus ring. Every field has a label, and every icon button has a name for screen readers. Prefer native elements (`button`, `a`, `input`) to a `div` with a click handler.
* **Console:** NEVER leave `console.log` in the code. No screen may cause a React warning or a console error: the end-to-end tests fail on any.

## 7. Documentation
* **Docstrings:** All public Python modules, classes, and functions MUST have Google-style docstrings explaining `Args`, `Returns`, and `Raises`.
* **Comments:** Write comments only to explain *why* a non-obvious decision was made, never *what* the code is doing. Remove all TODOs before completing a task unless tracked in an issue.
* **Spec References:** Cite the requirement id or spec section that code implements, as the code already does (`# STG-4: ...`, `(spec 2.8)`), so a reviewer can check it against `docs/spec.md`. When a change renumbers or removes a spec item, update the code that cites it.

## 8. Testing Standards
* **Every Change Is Tested:** A change adds or updates the tests that prove it. A bug fix starts with a test that fails without the fix.
* **Never Weaken a Test:** NEVER skip, loosen or delete a failing test to make it pass: fix the cause. NEVER commit `.only` or `.skip`.
* **Names:** A test's name says what it proves and cites the requirement, e.g. `"a move that fails goes back, with a message (BRD-7)"`.
* **Backend:** Write all tests using `pytest` functions and the fixtures in `backend/tests/conftest.py` (`client`, `db_path`, `engine`, `fake_clock`). Do not use `unittest.TestCase` classes. One file per area: `backend/tests/test_<area>.py`.
* **Backend Isolation:** Each test runs on its own real, temporary SQLite database. NEVER mock the database: the delete rules and checks live in it, and must be tested there. Today is fixed by `fake_clock`; use `monkeypatch` for the environment. Tests never reach the network.
* **Frontend:** Vitest and Testing Library, beside the code as `*.test.ts` or `*.test.tsx`. Query by role or label, as a user would; use `getByTestId` only when nothing else fits.
* **End to End:** Playwright Test in `e2e/`. Specs import `test` and `expect` from `e2e/fixtures.ts`, never straight from `@playwright/test`, so every test fails on a console error or a request that leaves the computer. Find elements by role or label. Reset the data at the start of each file. NEVER use a fixed wait (`waitForTimeout`) where a condition can be awaited; where there is no condition to wait for, comment why. NEVER point the tests at the user's database.
* **Speed:** A change to a table, the board or the dashboard keeps PERF-1 and PERF-2 (spec 1.13), which `e2e/speed.spec.ts` and `backend/tests/test_speed.py` check.

## 9. Verification Gates (Must Pass Before Finishing)
Before concluding any task, run these checks in order and resolve all errors:
1. **Frontend Types:** `npm run typecheck --workspace frontend`
2. **Test:** `npm test` (every suite: backend, frontend and end to end)

Once Ruff and mypy are installed, these join the gates, before the tests:
* **Format:** `uv run ruff format --check backend`
* **Lint:** `uv run ruff check backend`
* **Type Check:** `uv run mypy backend`

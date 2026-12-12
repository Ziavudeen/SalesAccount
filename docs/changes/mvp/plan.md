# Accountable MVP: plan

This plan builds the MVP in `docs/intent.md` to the design in `docs/spec.md`. A fresh session can follow it phase by phase. Requirement ids such as `STG-4` refer to section 1 of the spec, and section numbers such as "spec 2.5" refer to its section 2.

**How to work through it**

- Do the phases in order. A phase is done when its tests pass and `npm test` is green. Then update `docs/STATUS.md` and commit with the message given, so a stopped build can pick up from the last commit.
- Before a phase, read the spec sections it names. Before any phase that touches the UI (4 to 9), load the `brand` skill. The brand takes priority over general design guidance.
- Build what the spec says and nothing more. Where the spec is silent, choose the simplest option and note it in `docs/STATUS.md`.
- The nine concerns at the top of the spec are taken as answered by their recommendations, as the spec itself does. Risk 1 says what changes if one of them is answered differently.

---

## Files that change

Every file below is new except `docs/STATUS.md`. These stay as they are: `README.md` (the course's guide), `docs/intent.md`, `docs/spec.md`, `docs/TECH_STACK.md`, `docs/mockups/`, and `.gitignore`, which already ignores `*.db` and its WAL files, `node_modules/`, `.venv/` and Playwright's output.

### Root and scripts

| Path | What it holds | Phase |
|---|---|---|
| `package.json` | npm workspaces `["frontend"]`. Scripts: `dev` (`node scripts/dev.mjs`), `seed` (`uv run python -m backend.seed`, so `npm run seed -- --large` passes `--large` through), `test` (the three suites below in turn, stopping at the first failure), `test:backend` (`uv run pytest`), `test:frontend` (Vitest in the workspace), `test:e2e` (`playwright test -c e2e/playwright.config.ts`). Dev dependencies: `@playwright/test`, `concurrently`, `open` | 0 |
| `package-lock.json` | Locked frontend and tooling versions | 0 |
| `pyproject.toml`, `uv.lock`, `.python-version` | The Python 3.12 project: FastAPI, Uvicorn, SQLAlchemy 2, Pydantic 2; a dev group with pytest and httpx; pytest settings (`testpaths = ["backend/tests"]`, `pythonpath = ["."]`) | 0 |
| `scripts/dev.mjs` | `npm run dev` (RUN-1). Uses Node's built-ins only until the installs are done. Checks for Node.js 24+ and uv, and if one is missing says which and links to its install page. Runs `npm install` when `node_modules` is missing or older than `package-lock.json`, then `uv sync`. Then starts Uvicorn (with reload, on 127.0.0.1) and Vite together through `concurrently`, waits for Vite's port, and opens the dashboard with `open`. Ctrl+C stops both, including Uvicorn's reload process | 0 |

### Backend

| Path | What it holds | Phase |
|---|---|---|
| `backend/__init__.py` | Makes `backend` a package | 0 |
| `backend/main.py` | `create_app()`: the routers under `/api`; a lifespan that creates the tables and loads the sample data when the database is new (SMP-1); handlers that turn service errors into the 404 and 409 replies of spec 2.5; the test router only when `ACCOUNTABLE_TEST_MODE=1` | 0, grows in 1 to 3 |
| `backend/config.py` | Settings from the environment variables in spec 2.12 | 1 |
| `backend/db.py` | The engine; `PRAGMA foreign_keys = ON` and WAL on every connection; the six tables with their checks and indexes (spec 2.4); `create_all`. Creates `backend/data/` if it's missing | 1 |
| `backend/clock.py` | `today()` (local date) and `now()` (UTC), replaceable in tests | 1 |
| `backend/rules.py` | Pure functions: the stage table, `is_open`, `usual_probability`, `apply_stage_change` (probability and close date), `is_late`, `follow_up_group`, `expected_value`, `position_between`, `needs_renumber`, `funnel_reach` | 1 |
| `backend/errors.py` | `NotFound` and `RuleBroken(code, detail)`, raised by services. A small addition to the file list in spec 2.2 | 1 |
| `backend/schemas.py` | Pydantic request and reply models for every endpoint in spec 2.5, with the field rules of spec 1.1 | 1 (settings), 2, 3 |
| `backend/services/settings.py` | The monthly target | 1 |
| `backend/services/organizations.py`, `contacts.py`, `deals.py`, `activities.py`, `timeline.py` | Adding, reading, changing and deleting; the link rules (LNK-1 to LNK-4); the stage rules on `PATCH`; delete impact; timelines | 2 |
| `backend/services/pipeline.py` | The board with its 30-day window, moving a card, renumbering a column | 3 |
| `backend/services/dashboard.py` | Every dashboard figure, from one query per figure group | 3 |
| `backend/routers/settings.py`, `organizations.py`, `contacts.py`, `deals.py`, `activities.py`, `pipeline.py`, `dashboard.py` | One thin router per area: check the request, call the service, reply | 1 to 3 |
| `backend/routers/testing.py` | `POST /api/test/reset`, mounted only in test mode. Named so pytest never collects it | 1 |
| `backend/seed.py` | `python -m backend.seed [--large]`: builds the sample set or the large set from a fixed random seed, with every date relative to `clock.today()`; rebuilds the tables and loads them in one transaction, in the same file; checks the counts of SMP-3 before committing | 1 |
| `backend/seed_data.py` | Hand-written lists: organizations and industries, people and job titles, deal names, activity descriptions | 1 |
| `backend/tests/conftest.py` | A temporary database for each test, today fixed at 2026-12-09, a TestClient, small factories for each record | 1 |
| `backend/tests/test_*.py` | Listed under Proof | 0 to 3 |

### Frontend

| Path | What it holds | Phase |
|---|---|---|
| `frontend/package.json` | The libraries in spec 2.3, at their current stable versions (Recharts 3 or later, for React 19). Scripts `dev`, `build`, `test` | 0 |
| `frontend/vite.config.ts` | Host 127.0.0.1 and port from `ACCOUNTABLE_WEB_PORT`; `/api` proxied to `http://127.0.0.1:${ACCOUNTABLE_API_PORT}`; Vitest settings (jsdom, the setup file, `TZ` set to a zone behind UTC so day-shift bugs show up) | 0 |
| `frontend/tsconfig.json`, `index.html`, `components.json`, `public/favicon.svg` | TypeScript, the page, shadcn/ui settings, the Accountable mark as favicon | 0 |
| `frontend/src/main.tsx`, `App.tsx` | Providers (TanStack Query, the router, tooltips, Sonner) and the routes of spec 2.7 | 0, 4 |
| `frontend/src/styles/theme.css` | Tailwind theme with only the brand's tokens (spec 2.9): colors, strong shades, tints, chart shades, radii, the shadow, the three Fontsource fonts, reduced motion | 0, 4 |
| `frontend/src/test/setup.ts` | Testing Library's matchers | 0 |
| `frontend/src/api/client.ts`, `types.ts` | The fetch client (JSON in and out, failures as an `ApiError` with `detail` and `code`) and the types of the API's replies | 4 |
| `frontend/src/api/organizations.ts`, `contacts.ts`, `deals.ts`, `activities.ts`, `pipeline.ts`, `dashboard.ts`, `settings.ts` | Query keys, queries and mutations for each area, with the invalidations of spec 2.7 | 4 to 8 |
| `frontend/src/lib/format.ts`, `dates.ts`, `stages.ts`, `sorting.ts`, `diff.ts`, `deleteCopy.ts` | Pure helpers: formats (spec 2.10); days, late deals and follow-up groups; the stage table and its colors; table comparators and search; the changed fields for a `PATCH`; the wording of every delete dialog | 4 |
| `frontend/src/lib/board.ts` | The board's and the columns' figures, the result of a move, and the cards above and below a drop | 7 |
| `frontend/src/components/ui/*` | shadcn/ui components restyled to the brand: button, input, textarea, label, dialog, alert-dialog, select, popover, command, tooltip, checkbox, toggle-group, skeleton, sonner | 4 |
| `frontend/src/components/*` | AppShell, Sidebar, PageHeader, DataTable, ConfirmDialog, StatTile, StageBadge, StatusBadge, LateBadge, Money, RecordCombobox, EmptyState, ErrorState, NotFound, `useDocumentTitle` | 4 |
| `frontend/src/components/Timeline.tsx`, `ActivityComposer.tsx` | The timeline and the form at its top | 6 |
| `frontend/src/features/organizations/` | OrganizationsPage, OrganizationPage, OrganizationForm, `schema.ts` | 5 |
| `frontend/src/features/contacts/` | ContactsPage with its status filter, ContactPage, ContactForm with the LNK-4 warning, `schema.ts` | 5 |
| `frontend/src/features/deals/` | DealsPage, DealPage with the row of stages, DealForm, `schema.ts` | 5 |
| `frontend/src/features/activities/` | ActivityForm (the edit dialog), `schema.ts` | 6 |
| `frontend/src/features/pipeline/` | PipelinePage, BoardHeader, Column, ColumnHeader, DealCard, `useMoveDeal.ts` (the move before the server replies, and the roll-back), the keyboard announcements | 7 |
| `frontend/src/features/dashboard/` | DashboardPage, Scoreboard (TargetRing, RevenueChart), EditTargetDialog, FigurePanels, PipelineByStage, WonLostChart, SalesFunnel, FollowUps, RecentActivity, `shape.ts` (chart data and derived figures from the reply) | 8 |
| `frontend/src/**/*.test.ts(x)` | Listed under Proof | 0 to 8 |

### End to end

| Path | What it holds | Phase |
|---|---|---|
| `e2e/playwright.config.ts` | The installed Chrome (`channel: "chrome"`), one worker, spec files one at a time. Two `webServer`s: the backend on 8100 and the frontend on 5273, with `ACCOUNTABLE_TEST_MODE=1`, `ACCOUNTABLE_API_PORT=8100` and `ACCOUNTABLE_DB_PATH=e2e/.data/test.db`, never reusing a running server | 0 |
| `e2e/global-setup.ts` | Refuses to run if the test database path is the user's; loads the app once so Vite's first compile doesn't count against a test | 0 |
| `e2e/fixtures.ts` | A `test` that fails on any console error and on any request to a host other than 127.0.0.1 or localhost; `resetData("sample" \| "large")`; API helpers for checking figures; `dragCard()` with stepped mouse moves; an allow-list for console errors a test expects, such as a 404 it provokes | 0, grows |
| `e2e/*.spec.ts` | Listed under Proof | 0, 4 to 9 |

### Docs

| Path | What it holds | Phase |
|---|---|---|
| `docs/STATUS.md` | What to install first (Node.js 24+, uv, and Google Chrome for the tests), with links; how to run, reset and test; what's done after each phase and what's next | Every phase |

---

## Order of work

### Phase 0: The skeleton and the one command

Read: spec 2.1, 2.2, 2.3, 2.12, `docs/TECH_STACK.md`.

- The root `package.json`, `pyproject.toml` and lockfiles.
- A minimal `backend/main.py` with `create_app()` and no routes yet.
- The frontend: Vite, React and TypeScript, Tailwind, the three Fontsource fonts, the base of `theme.css`, the favicon, and a placeholder screen for each route in the five-section rail.
- `scripts/dev.mjs`, as in the file table.
- The three test runners wired together: a pytest test, a Vitest test and `e2e/app.spec.ts` with its first checks, so `npm test` runs all three from the start.
- `docs/STATUS.md`: what to install and how to run.

**Done when** `npm run dev` on this Windows machine, from a clean checkout, installs everything, starts both servers and opens the dashboard placeholder; Ctrl+C leaves nothing listening on 8000 or 5173; and `npm test` is green.
**Commit:** `Build: phase 0, skeleton and npm run dev`

### Phase 1: Database, rules and sample data

Read: spec 1.1, 1.2, 1.3, 1.10, 1.11, 1.12, 2.4, 2.6.

- `config.py`, `clock.py`, `db.py`, `errors.py` and `rules.py`.
- The target: `services/settings.py`, its router, its schemas.
- Startup in `main.py`: create the tables, and load the sample data if the database has no organizations.
- `seed.py` and `seed_data.py`. Build the sample set by design rather than drawing at random and hoping the counts come out right: fix the 45 deals' stages and close months first (16 won with the months that beat and miss $60,000 chosen on purpose, this month's revenue between 40% and 80% of the target, 3 won and 2 lost in the last 30 days, 4 open deals late), then give each its stage history, then make customers of contacts at organizations with won deals, then add the activities and the follow-ups relative to today. The random seed only picks names, values within each band and times of day. The large set has the same shape at its larger counts.
- `routers/testing.py` for the test reset.

**Done when** the tests for rules, the database, the sample data, the target and keeping data pass (see Proof), `npm run seed` and `npm run seed -- --large` work, and starting on a new file loads the sample data.
**Commit:** `Build: phase 1, database, rules and sample data`

### Phase 2: The records API

Read: spec 1.1, 1.2, 1.4, 1.5, 1.6, 2.5, 2.6.

- Schemas, services and routers for organizations, contacts, deals and activities, as in spec 2.5, including each `delete-impact`.
- The stage rules on `PATCH /api/deals/{id}` (spec 2.5, "Changing a deal"), in one transaction with the stage-change entry.
- The link rules: a deal's main contact at its organization; a contact's change of organization clearing them as main contact on the old organization's deals, with the count in the reply.
- Timelines for contacts and deals: two queries, merged and sorted in Python.
- The 404, 409 and 422 replies in the shapes of spec 2.5, with 409 messages that can be shown as they are.

**Done when** the organization, contact, deal, activity and timeline tests pass.
**Commit:** `Build: phase 2, records API`

### Phase 3: The pipeline and dashboard API

Read: spec 1.8, 1.9, 2.5 ("Moving a card" and the dashboard reply), 2.6, 2.11.

- `GET /api/pipeline`: the open deals and those closed on or after 30 days before today, by position in each stage.
- `POST /api/deals/{id}/move`: the position from the cards above and below, renumbering when two positions get closer than 0.000001, 409 for a neighbour in another stage, and the stage rules when the stage changes, keeping the dropped place.
- `GET /api/dashboard`: the 12 months, the open pipeline by stage, the funnel (Concern 2, with `rules.funnel_reach`), recent activity and follow-ups.
- The backend speed test against the large set. Fix any endpoint over 100 ms now, while the queries are fresh.

**Done when** the pipeline, dashboard and backend speed tests pass.
**Commit:** `Build: phase 3, pipeline and dashboard API`

### Phase 4: The frontend foundation

Read: spec 2.7, 2.8 (app shell, tables, loading and errors), 2.9, 2.10. Load the `brand` skill.

- `theme.css` with every token in spec 2.9 and Tailwind's own color palette switched off, so only brand colors can be used.
- The shadcn/ui components, restyled: no outlines on panels or cards, inputs filled with the page color, the Cerulean focus ring, the radii and the shadow.
- The API client, types and query defaults. The dashboard and the board always refetch when shown (DSH-9).
- The pure helpers in `lib/` except `board.ts`.
- The final AppShell and rail, PageHeader, badges, Money, StatTile, EmptyState, loading placeholders, ErrorState and the "Page not found" route, and tab titles.
- `DataTable` on TanStack Table: search as you type, sort by heading, 50 rows a page, the result count, the empty-search message with its clear button, and the search, sort, page and filter kept in the address.
- `ConfirmDialog` and `RecordCombobox`.

**Done when** the Vitest tests for the helpers and DataTable pass and `app.spec.ts` covers navigation, titles, "Page not found", fonts and no outside requests.
**Commit:** `Build: phase 4, frontend foundation`

### Phase 5: Organizations, contacts and deals

Read: spec 1.3, 1.4, 1.6, 1.7, 2.8 (tables, the three record pages, forms, delete dialogs), 2.10.

- The three tables with the columns, searches and starting sorts of TBL-3, and the contacts' status filter with its counts.
- The forms, in dialogs, on React Hook Form and Zod. The deal form fills in the probability from the stage, fixes it for Won and Lost, fills in today on Won or Lost and changes the date's label, offers only the organization's contacts and clears the main contact when the organization changes. The contact form shows the LNK-4 warning before saving. Edits send only what changed.
- Adding from a record's page fills in the organization, or the contact and their organization (TBL-7).
- The delete dialogs, worded from `delete-impact` (spec 2.8), with "View its deals" for an organization that has deals, and going back to the table after deleting from a record's page.
- The three record pages, with the timeline column left as a placeholder for Phase 6. Late labels everywhere LATE-2 lists. "This deal doesn't exist" for a missing record.
- After every change, the messages of spec 2.10 and the invalidations of spec 2.7.

**Done when** the form and delete-wording tests pass and `organizations.spec.ts`, `contacts.spec.ts` and `deals.spec.ts` pass.
**Commit:** `Build: phase 5, organizations, contacts and deals`

### Phase 6: Timelines and activities

Read: spec 1.5, 2.8 (timeline, activity form, delete dialogs).

- `Timeline`: day headings, newest first; activities with their icon, time, follow-up date and Done box, and Edit and Delete on hover and focus; stage-change entries in a quieter style with no controls; entries from a deal showing its name as a link.
- `ActivityComposer`: Note, Call or Email as a three-way switch, the description, "When" (now unless changed) and an optional follow-up date.
- The edit dialog and the delete dialog for an activity.
- Invalidations: a change on a deal also refreshes its main contact's timeline and the dashboard.

**Done when** the timeline component and activity form tests pass and `timeline.spec.ts` passes.
**Commit:** `Build: phase 6, timelines and activities`

### Phase 7: The pipeline board

Read: spec 1.8, 2.5 ("Moving a card"), 2.7 ("Moving a card"), 2.8 (pipeline), 2.11. Load the `brand` skill and open `docs/mockups/b-scoreboard.html`.

- `lib/board.ts`, test first: the figures, the result of a move and the cards above and below a drop.
- The board with dnd-kit: one sortable list per column, a pointer sensor that starts a drag only after a few pixels so a click still opens the deal, a keyboard sensor (BRD-10) with plain-language announcements, and a drag overlay with the tilt, the deeper shadow, the faded copy and the dashed "Drop here" gap.
- `useMoveDeal`: on drop, cancel the board's queries, update the cached board at once, send the move, roll back with a message if it fails, and refresh the board, the deals list and the dashboard either way. The messages after a move to Won or Lost, and after reopening a deal (Concern 3).
- The board header, the column headers with their share-of-value bar, the cards, the "+" button that opens the deal form at that stage, and a click on a card opening the deal.
- Memoized cards. Load the large set and try a drag by eye before calling the phase done. If it's slow, deal with it now (Risk 9).

**Done when** the board tests pass and `pipeline.spec.ts` passes.
**Commit:** `Build: phase 7, pipeline board`

### Phase 8: The dashboard

Read: spec 1.9, 1.10, 2.5 (the dashboard reply), 2.8 (dashboard), 2.9 (charts, Midnight surfaces). Load the `brand` skill and open the mockup.

- `shape.ts`, test first: progress, the amount to go or by which the target is beaten, days left, which months met the target, the funnel's share of New's value, the stage proportions.
- The scoreboard: the ring, the figures, "Edit target", and the revenue line chart with the dashed target line, filled and hollow points, the dotted line to this month's point marked "so far", and the faint Sea Green fill.
- The three figure panels, the open pipeline by stage, the won and lost bar chart, the sales funnel with Lost beneath it.
- Follow-ups in three groups, with a checkbox to mark done and Undo in the message; recent activity with relative times.
- A tooltip with exact figures on every chart, and axes that say what's measured.

**Done when** the shape tests pass and `dashboard.spec.ts` passes.
**Commit:** `Build: phase 8, dashboard`

### Phase 9: Speed and finish

Read: spec 1.13, 2.9 ("Using it without a mouse", "Motion", "Screen size"), 2.11, 2.13.

- `speed.spec.ts` against the large set. Fix whatever is over 200 ms.
- A pass over every screen with the keyboard only: focus rings, names on icon buttons, the board's announcements.
- Reduced motion, and the layout at 1,024 and 1,280 px wide.
- Screenshots of the dashboard and the board at 1,440 by 900, compared with `docs/mockups/b-scoreboard.png`, and every other screen checked against the brand's rules (spec 2.9, "What the brand rules out"). Fix what differs by accident.
- `npm test` twice in a row from a clean state, and a check that `backend/data/accountable.db` is unchanged by it.
- `docs/STATUS.md` brought up to date, with the checks by hand under Proof as what's next.

**Done when** `npm test` is green, including `speed.spec.ts`, and the screenshots match the mockup's design.
**Commit:** `Build: phase 9, speed and finish`

---

## Risks

1. **A concern is answered differently.** The plan assumes the spec's nine recommendations. *If one changes:* stage colors (1) touch Phases 4, 7 and 8; the funnel (2) touches 3 and 8; reopening (3) touches 1 to 3 and 7; a contact moving (4) touches 2 and 5; timelines (5) touch 2 and 6; per-month targets (6) touch 1, 3 and 8; the speed data (8) touches 1 and 9. Update the spec first, then the affected phases.

2. **Stopping both servers on Windows.** Ctrl+C doesn't reach child processes on Windows the way it does on Mac and Linux, and Uvicorn's reload runs a second process. A leftover one keeps port 8000 busy and the next start fails. *Mitigation:* start both through `concurrently`, which kills whole process trees on every platform, and check the ports are free after Ctrl+C in Phase 0. If a port is busy at start, `dev.mjs` says which and what to do.

3. **`localhost` meaning IPv6.** On Windows and recent Node.js, `localhost` can resolve to `::1` while Uvicorn listens on 127.0.0.1, so Vite's proxy and Playwright's server checks fail with "connection refused". *Mitigation:* use 127.0.0.1 for every host, proxy target and test URL.

4. **The first start needs the internet, and the start script can't use libraries before installing them.** *Mitigation:* `dev.mjs` uses only Node's built-ins for its checks and installs, and loads `concurrently` and `open` afterwards. `docs/STATUS.md` says the first start downloads libraries (Concern 7). Fonts are bundled, and a test fails on any request that leaves the computer.

5. **The sample data's rules interlock, and its dates move.** Targets beaten and missed, this month at 40% to 80% of the target, 30-day windows, late deals and follow-ups all depend on today. On the 1st of a month, in January, or on February 29, a careless generator breaks a count. *Mitigation:* build the deals by design (Phase 1), have `seed.py` check SMP-3 before committing, and test the generator with several fixed todays.

6. **Days shifting by one in the browser.** `new Date("2026-12-10")` is read as midnight UTC, which is the day before in the Americas. *Mitigation:* parse every close date and follow-up date with one helper in `lib/dates.ts` (date-fns `parseISO`, which reads a bare date as local), never with `new Date(string)`. Vitest runs in a zone behind UTC so a slip shows up.

7. **SQLite ignoring foreign keys.** SQLite turns them off on every new connection unless told otherwise, and then cascades and "set null" silently don't happen. *Mitigation:* turn them on in a connection listener in `db.py`, and test that each delete rule happens at the database level.

8. **Dragging between columns.** Sortable lists across several columns, a card that stays exactly where it was dropped, an update before the server replies and a refetch afterwards can flicker, put a card back in the wrong place, or race when two cards are moved quickly. Playwright's `dragTo` also doesn't start a dnd-kit drag. *Mitigation:* work out the neighbours from the final arrangement in a tested pure function; cancel pending board queries before updating the cache; refresh only once the move is settled; drag in tests with stepped mouse moves; also test keyboard moves.

9. **The board with the large set.** Around 900 open deals means over 200 cards a column, and dnd-kit measures every sortable item during a drag. Spec 2.11 offers TanStack Virtual if it's slow, but virtual lists and dnd-kit's sortable lists work together awkwardly. *Mitigation:* memoize cards and keep each card's props stable; measure in Phase 7, not Phase 9; if it's still slow, virtualize the columns then, with the drop-index function already tested.

10. **Every end-to-end test fails on a console error.** React's warnings in development (keys, controlled inputs), chart library warnings, a missing favicon, and Chrome's "Failed to load resource" for any 4xx reply all count. *Mitigation:* fix warnings rather than filter them; ship a favicon; have the forms check rules first so the 409s and 422s are rare; let a test name the one error it provokes on purpose, such as the 404 behind "This deal doesn't exist".

11. **Measuring 200 ms reliably.** A busy laptop or Vite's first compile can make a timing test fail for reasons that aren't the app. *Mitigation:* warm up in global setup; time inside the page with `performance.now()` from the action to a `data-ready` mark; time navigation within the app, since a cold page load also includes Vite's compile; take the median of five runs; run the speed spec last.

12. **Tests touching the user's data.** *Mitigation:* pytest uses a temporary file per test; Playwright starts its own servers on 8100 and 5273 with its own database file and never reuses a running server; global setup refuses the user's database path; the reset route exists only in test mode, and a test proves it's absent otherwise.

13. **Reseeding while the app runs.** Dropping and recreating tables while the running app holds a connection can hit "database is locked". *Mitigation:* seed in one transaction with a busy timeout, and test it with a second connection open. If dropping tables while connected proves unreliable, clear the rows instead and rebuild the tables only when their shape has changed.

14. **Drifting from the brand.** shadcn/ui's defaults bring outlines, borders, grey palettes and ring offsets the brand rules out. *Mitigation:* switch off Tailwind's default colors, restyle the components once in Phase 4, and compare with the mockup in Phases 7 to 9.

15. **Rules written twice.** The stage table and the field rules live in both `rules.py` and `lib/stages.ts`, and in Pydantic and Zod. *Mitigation:* both sides test the stage table against STG-2; the API is the final check, and the forms show its 409 and 422 messages if they ever disagree.

16. **The build is long.** A usage limit or a lost session can stop it mid-phase. *Mitigation:* a commit and a `docs/STATUS.md` update at the end of every phase, so a fresh session can read where it stopped and carry on.

---

## Proof

`npm test` runs every test below, needs nothing else running and never changes the user's data (RUN-5). Charts aren't unit tested, because Recharts draws nothing in jsdom: their data is tested in `shape.ts`, and the charts themselves in the browser.

### Backend unit and API tests (pytest, `backend/tests/`)

Each test has its own temporary database, with today fixed at 2026-12-09 unless it says otherwise.

| File | What it proves |
|---|---|
| `test_app.py` | The app starts; an unknown `/api` path gets a 404 in JSON (Phase 0) |
| `test_rules.py` | The stage table matches STG-1 and STG-2. Probability on a stage change: the usual one, the one sent, 100 for Won and 0 for Lost whatever is sent, a hand-set one kept when the stage doesn't change (STG-3 to STG-6). Close date set to today on Won or Lost unless sent, kept on reopening (STG-7, STG-8). Late: yesterday is late, today isn't, a won deal never is (LATE-1). Follow-up groups around today (ACT-3). Expected value (STG-10). Positions: top, bottom, between, empty column, and when to renumber. Funnel reach: open, won, lost with history, lost with none, a deal created past New |
| `test_db.py` | Foreign keys and WAL are on. The database itself refuses a deal with no organization, deleting an organization with deals, an activity on both or neither of a contact and a deal, an unknown stage, status or type, a negative value, a probability over 100 and a second organization whose name differs only in capitals |
| `test_settings.py` | The target reads $60,000 after seeding, can be changed, and refuses zero, a negative amount and a fraction (TGT-1) |
| `test_organizations.py` | Add, read, change; name required, 200 characters at most, unique ignoring capitals (409). The list's contact count, open deal count and open pipeline value count only open deals. A page has its contacts and deals (LNK-5). Delete impact counts. Deleting with deals is refused with `organization_has_deals` and changes nothing (DEL-2); deleting without deals keeps the contacts, with no organization (DEL-3). Missing records get the 404 shape |
| `test_contacts.py` | Saved with no organization (LNK-1); status starts as Lead; bad email and status refused. A page has the organization and the deals where they're main contact (LNK-5). Changing organization clears them as main contact on the old organization's deals only, and the reply gives the count (LNK-4). Delete impact counts; deleting removes their activities and keeps their deals with no main contact (DEL-4) |
| `test_deals.py` | Organization required (LNK-2); a main contact from another organization refused, also when the organization is changed and the contact isn't (LNK-3). Value whole dollars from 0 to 100,000,000. A new deal goes to the top of its column. Through `PATCH`: every case of STG-4 to STG-9, including one stage-change entry per change and none for a save without a change of stage, a reopened deal keeping its close date and showing late, a won deal's close date corrected by hand. Delete impact counts; deleting removes its activities and stage history (DEL-5). The list carries organization and contact names |
| `test_activities.py` | Logged on a contact or a deal, never both or neither (ACT-1). Type, description, time, follow-up date and done can be changed; the contact or deal can't (ACT-2). Marked done and not done (ACT-4). Deleting removes only that one (DEL-6). There is no route that changes or deletes a stage-change entry (ACT-8) |
| `test_timeline.py` | A deal's timeline has its activities and stage changes (ACT-5). A contact's has their own activities plus the activities and stage changes of the deals where they're main contact now, each with the deal's name, and these move when the main contact changes (ACT-6, Concern 5). Newest first, with ties broken by the most recently created (ACT-7) |
| `test_pipeline.py` | The board has every open deal and only the won and lost deals closed in the last 30 days, with day 30 in and day 31 out (BRD-1), in position order. Moves to the top, the bottom and between two cards, in the same column and another (BRD-3, BRD-4); renumbering keeps the order; a neighbour in another stage gets a 409. A move within a column records nothing and keeps a hand-set probability; a move across columns applies the stage rules and keeps the dropped place; a move to Won sets today. Positions are still there when read again (BRD-5) |
| `test_dashboard.py` | On a small known data set: 12 months, oldest first, ending this month, with won revenue and won and lost counts by close month, and a deal from 13 months ago left out (DSH-2, DSH-3). The open pipeline, its expected revenue and both by stage (DSH-4). The funnel's count and value per step, including lost deals at their furthest stage, deals that skipped stages, deals outside the 12 months left out, and Lost beside it (DSH-5). Recent activity: the 10 latest of activities and stage changes mixed, with future-dated activities left out (DSH-6). Follow-ups: done ones left out, three groups in the right order (DSH-7). A changed target and a deal marked won both show in the next reply (DSH-8, DSH-9) |
| `test_seed.py` | The sample data matches SMP-3 in every count and shape, including stage histories consistent with each deal's stage and how far each lost deal got, and only `.example` emails and websites. The same with today fixed at a mid-month day, the 1st and the last day of a month, January 1 and February 29, 2028 (SMP-4). Two loads on the same day are identical (SMP-4). The large set has its counts (SMP-5). `python -m backend.seed` run as a command on a temporary file replaces existing data, also while another connection is open (RUN-4) |
| `test_persistence.py` | Records are still there after the app is created again on the same file, and starting on a non-empty file doesn't reload the sample data (RUN-3). A new file gets the sample data on first start (SMP-1). The reset route is a 404 without test mode and works with it |
| `test_speed.py` | With the large set, every `GET` in spec 2.5, a `PATCH` to a deal and a move answer in under 100 ms, as the median of five after a warm-up (PERF-2) |

### Frontend unit tests (Vitest, beside the code)

| File | What it proves |
|---|---|
| `App.test.tsx` | The app renders the rail with its five sections (Phase 0) |
| `lib/stages.test.ts` | The stage table matches STG-1 and STG-2, which stages are open, and each stage's and status's colors (spec 2.9) |
| `lib/format.test.ts` | `$48,000`; `$50k` and `$1.2M` on axes; `75%`; `Dec 8` this year and `Jan 15, 2027` otherwise; `2:30 PM`; "5 min ago", "2 hours ago", "Yesterday", then the date (spec 2.10) |
| `lib/dates.test.ts` | A day string never shifts, in a zone behind UTC. Late deals (LATE-1). Follow-up groups (ACT-3). Due labels: "3 days overdue", "Due today", "Thu, Dec 10". Day headings: "Today", "Yesterday", "Thursday, December 3". Days left in the month |
| `lib/sorting.test.ts` | Search matches any part of the listed fields, ignoring capitals (TBL-2). Stage in pipeline order, status as Lead, Qualified, Customer, and empty values last in both directions (TBL-4) |
| `lib/diff.test.ts` | An edit sends only the fields that changed |
| `lib/deleteCopy.test.ts` | Every dialog's wording in spec 2.8, singular and plural, with zero counts leaving their sentence out (DEL-1 to DEL-5) |
| `components/DataTable.test.tsx` | Search as you type, sort on heading clicks ascending then descending, 50 rows a page with the count and next and previous, a new search back to page 1, the empty-search message, state kept in the address (TBL-1, TBL-2, TBL-5) |
| `features/contacts/ContactsPage.test.tsx` | The status filter's counts, and the filter and search together (TBL-6) |
| `features/*/schema.test.ts` | Each form's field rules match spec 1.1 |
| `features/deals/DealForm.test.tsx` | Choosing a stage fills its probability (STG-4); Won and Lost fix it at 100% and 0%, fill in today and relabel the date (STG-6, STG-7); the main contact is disabled until an organization is chosen, offers only its contacts, and clears when the organization changes (LNK-3) |
| `features/contacts/ContactForm.test.tsx` | The LNK-4 warning, with the deal count and organization name |
| `components/Timeline.test.tsx` | Day headings, newest first; stage-change entries with no controls (ACT-8); a deal's entries show its name as a link (ACT-6) |
| `lib/board.test.ts` | The board's and each column's count, value and expected revenue, with only open deals in the board's totals (BRD-6). A move's stage, probability, close date (set on Won or Lost, kept on reopening) and place (BRD-3, STG-4 to STG-8). The cards above and below for a drop at the top, the bottom, the middle, and up or down its own column |
| `features/dashboard/shape.test.ts` | Progress past and short of 100%, still to go and target beaten by, days left (DSH-2); months that met the target; this month marked "so far"; the funnel's share of New's value; the stage proportions in the pipeline visual |

### End-to-end tests (Playwright Test, `e2e/`)

Every test fails on a console error or a request that leaves the computer. Each file resets the data before it starts, and the files run one at a time.

| File | What it proves |
|---|---|
| `app.spec.ts` | `/` opens the dashboard (DSH-1). The rail has the five sections in order, each opens its screen and shows as current. Each screen's tab title. An unknown address shows "Page not found" with a link back. The three fonts load from the app, and nothing is fetched from outside (RUN-2) |
| `organizations.spec.ts` | The table starts sorted by name; search narrows as you type and shows the count; "No organizations match" clears; every heading sorts both ways; search and sort survive a reload. Add, then reload and it's there; a duplicate name in other capitals is refused by the field. Edit, then reload. The page shows notes, a website link with `https://`, its contacts and its deals. Adding a contact or deal there fills in the organization. Deleting one with deals shows "can't be deleted yet" with the count, "View its deals" goes to its page, and nothing is deleted (DEL-2). Deleting one without deals says how many contacts are kept, and afterwards they have no organization (DEL-3). Cancel changes nothing (DEL-1). Deleting from its page goes back to the table (DEL-7) |
| `contacts.spec.ts` | The status chips show counts and filter, together with search, and survive a reload (TBL-6). 60 contacts make two pages; a new search goes back to page 1 (TBL-5). Status sorts Lead, Qualified, Customer (TBL-4). Add a contact with no organization, starting as Lead (LNK-1); a bad email is refused by the field. Changing the organization of a main contact shows the warning and, after saving, those deals have no main contact (LNK-4). The page shows the organization, a mailto link and their deals, late ones labelled. Adding a deal there fills in the contact and organization (TBL-7). Deleting gives both counts, and afterwards their deals are kept with no main contact (DEL-4) |
| `deals.spec.ts` | The table starts with the soonest close date; stage sorts in pipeline order. Late deals are labelled in the table, on their page and on their organization's page (LATE-2). A deal can't be saved without an organization (LNK-2); the main contact is disabled until one is chosen, then offers only its contacts, and clears when it changes (LNK-3). Choosing a stage fills its probability; Won fixes 100% and fills today's date as "Close date" (STG-4, STG-6, STG-7). A hand-set probability survives an edit of another field (STG-5). Changing the stage in the form shows "Moved from Proposal to Negotiation" in the timeline (STG-9). Every change survives a reload. Deleting gives the activity count, and the deal is gone from the table and the board (DEL-5). `/deals/999999` shows "This deal doesn't exist" |
| `timeline.spec.ts` | Log a note, a call and an email on a contact and on a deal; they show newest first under day headings, with a follow-up date and Done box where set (ACT-1, ACT-7). A deal's activity shows on its main contact's timeline with the deal's name linked (ACT-6). Edit and delete an activity, with "Delete this call?" (ACT-2, DEL-6). Mark done and not done (ACT-4). Stage-change entries appear on the deal and its main contact, with no edit or delete controls (ACT-5, ACT-8) |
| `pipeline.spec.ts` | Six columns in stage order; Won and Lost say "Closed in the last 30 days" and hold exactly the deals the API says closed then (BRD-1). Cards show their fields and late ones are labelled (BRD-2, LATE-2). Dragging Qualified to Proposal: with the server's reply held back, the card, the column figures and the board figures have already changed (BRD-6, BRD-7); after it, the card is where it was dropped at 50%, and the deals table shows the new stage and probability (BRD-3, STG-4). A card dragged higher and lower in its own column keeps its place after a reload (BRD-4, BRD-5). Dragging to Won shows "Moved to Won. Close date set to today, …" and the deal's close date is today (STG-7). Dragging back from Won shows the reopen message and the card shows late (STG-8). With the move made to fail, the card goes back and a message says it wasn't saved (BRD-7). "+" on Negotiation adds a deal at Negotiation, at the top (BRD-8). Clicking a card opens the deal (BRD-9). Space, an arrow key and Space move a card with the keyboard, and Escape cancels (BRD-10) |
| `dashboard.spec.ts` | The scoreboard, the line chart, the bar chart, the pipeline visual and the funnel are there with sample data (DSH-3 to DSH-5). This month's revenue, deals won, target, progress, still to go and days left, and the open pipeline figures by stage, match `GET /api/dashboard` (DSH-2, DSH-4). Changing the target to $80,000 changes progress and the target line at once, and after a reload (DSH-8, TGT-1). Winning a deal on the board raises this month's revenue and deals won (DSH-9). The follow-up groups' counts match the sample data; a follow-up logged for today appears under "Due today"; marking it done removes it, and Undo brings it back (DSH-7, ACT-3, ACT-4). Recent activity lists 10, newest first, includes a fresh stage change and leaves out a future-dated activity (DSH-6). Hovering a chart shows its exact figures |
| `speed.spec.ts` | With the large set: opening each screen from the rail, a search, a sort and a pipeline move each update the page in under 200 ms, as the median of five (PERF-1) |

### Checks by hand, at the Test stage

Tests are necessary but not enough (success criterion 9). Before the MVP is called done, someone:

- Starts it from a clean checkout with `npm run dev`, as the non-technical user would, following only `docs/STATUS.md`, on Windows and on Mac or Linux if one is at hand. Then turns off the internet, starts it again and uses every screen.
- Uses every section and every action in a real browser the way a salesperson would: adds, finds, sorts, edits and deletes an organization, a contact and a deal; filters contacts; logs, edits, completes and deletes activities; drags cards between and within columns, and with the keyboard; adds a deal in a column; changes the target; refreshes and restarts along the way. The browser's console stays open, and shows no errors.
- Checks each screen by eye against the brand and the chosen mockup.
- Loads the large set with `npm run seed -- --large` and checks that searching, sorting, opening screens and dragging feel instant. Then runs `npm run seed` while the app is open and sees the sample data after a refresh.
- Confirms that `npm test` left their own data unchanged.

### Success criteria and their proof

| Criterion in the intent | Proved by |
|---|---|
| 1. One command, lands on the dashboard with sample data | `app.spec.ts`, `dashboard.spec.ts`, `test_seed.py`, `test_persistence.py`, the clean-checkout start by hand |
| 2. Add, find, sort, edit, delete; changes kept; deletes do what they say; reset | The three table specs, `test_organizations.py`, `test_contacts.py`, `test_deals.py`, `test_persistence.py`, `test_seed.py`, `deleteCopy.test.ts`, `DataTable.test.tsx` |
| 3. Status filter, linked records, organization rules | `contacts.spec.ts`, `deals.spec.ts`, `ContactsPage.test.tsx`, `DealForm.test.tsx`, `test_contacts.py`, `test_deals.py` |
| 4. Pipeline moves, kept order, live figures, add in a column, late deals, Won and Lost dates and window | `pipeline.spec.ts`, `board.test.ts`, `test_pipeline.py`, `test_rules.py` |
| 5. Timelines, stage-change entries, follow-ups on the dashboard | `timeline.spec.ts`, `dashboard.spec.ts`, `Timeline.test.tsx`, `test_timeline.py`, `test_activities.py` |
| 6. Dashboard figures match and follow changes; revenue against target | `dashboard.spec.ts`, `shape.test.ts`, `test_dashboard.py`, `test_settings.py` |
| 7. Sharp, modern, on brand; line chart, bar chart, pipeline visual | `dashboard.spec.ts`, the mockup comparison in Phase 9, the check by eye |
| 8. Instant with a few thousand records | `speed.spec.ts`, `test_speed.py`, the large set by hand |
| 9. Used end to end in a real browser, no console errors | The console check in every end-to-end test, the walkthrough by hand |

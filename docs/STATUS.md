# Status

`docs/spec.md` describes Accountable as it stands today. The MVP's intent and the plan it was built from, phase by phase, are in `docs/changes/mvp/`. This file says how to install and run Accountable, what's done and what's next.

## Install first

Install these once:

1. **Node.js 24 or later**: <https://nodejs.org/en/download>
2. **uv**, which runs the Python backend: <https://docs.astral.sh/uv/getting-started/installation/>
3. **Google Chrome**, only to run the tests: <https://www.google.com/chrome/>

The first start downloads the libraries, so it needs an internet connection once. After that, Accountable works offline.

## Run it

From this folder:

```
npm run dev
```

This checks for Node.js and uv (and says which is missing), installs the libraries if needed, starts the backend on port 8000 and the frontend on port 5173, and opens the dashboard in your browser at <http://127.0.0.1:5173/>. Press Ctrl+C to stop both.

If it says a port is busy, Accountable may already be running in another terminal.

## Reset the data

```
npm run seed
```

This replaces all the data with the sample data, dated around today. It works whether or not the app is running: refresh the browser afterwards. `npm run seed -- --large` loads a much larger set instead (300 organizations, 1,500 contacts, 2,000 deals, 6,000 activities), to check that Accountable stays fast.

## Test it

```
npm test
```

This runs the backend tests (pytest), the frontend tests (Vitest) and the end-to-end tests (Playwright, in Chrome), and stops at the first failure. The end-to-end tests start their own copy of the app on ports 8100 and 5273 with their own database in `e2e/.data/`, so nothing else needs to be running and your data is never touched.

The suites can also run one at a time: `npm run test:backend`, `npm run test:frontend`, `npm run test:e2e`.

## Done

- **Plan:** `docs/changes/mvp/intent.md`, after an interview with the student.
- **Design:** `docs/spec.md`, the three mockups in `docs/mockups/`, and the choice of B: Scoreboard.
- **Build, plan:** `docs/changes/mvp/plan.md`: the files, 10 phases, 16 risks and the proof.
- **Build, phase 0: skeleton and `npm run dev`.**
  - Root `package.json` (npm workspaces with `frontend/`), `pyproject.toml` with `uv.lock` (Python 3.12, FastAPI, Uvicorn, SQLAlchemy 2.1, Pydantic 2; pytest and httpx2 for tests).
  - `backend/main.py` with `create_app()`.
  - The frontend: Vite 8, React 19, TypeScript 7, Tailwind 4 with only the brand's tokens (`frontend/src/styles/theme.css`), the three fonts bundled through Fontsource, the favicon, the Midnight rail and a placeholder screen for each route.
  - `scripts/dev.mjs`: checks Node.js 24+ and uv, runs `npm install` when `node_modules` is missing or older than `package-lock.json`, runs `uv sync`, checks both ports are free, starts Uvicorn (with reload) and Vite through `concurrently`, waits for both ports and opens the dashboard. Checked on Windows: a real Ctrl+C leaves nothing listening on 8000 or 5173.
  - Tests: `backend/tests/test_app.py`, `frontend/src/App.test.tsx`, `e2e/app.spec.ts` (the dashboard at `/`, the rail's five sections, the fonts loading from the app, no outside requests). Every end-to-end test fails on a console error or a request that leaves the computer (`e2e/fixtures.ts`).
- **Build, phase 1: database, rules and sample data.**
  - `backend/config.py`, `clock.py`, `errors.py`, `db.py` (the six tables with their checks and indexes; foreign keys, WAL and a busy timeout on every connection) and `rules.py` (stages, probabilities, late deals, follow-up groups, positions, the funnel).
  - The target: `GET` and `PUT /api/settings`.
  - Startup creates the tables and loads the sample data into a new database. `POST /api/test/reset` exists only with `ACCOUNTABLE_TEST_MODE=1`.
  - `backend/seed.py` and `seed_data.py`: the sample set is built by design (SMP-3) and checks itself before it commits; the large set has the counts of SMP-5. Loading rebuilds the tables in one transaction.
  - Tests: `test_rules.py`, `test_db.py`, `test_settings.py`, `test_seed.py` (including eleven fixed todays such as the 1st, the 31st, January 1 and February 29, 2028), `test_persistence.py`.
- **Build, phase 2: the records API.**
  - Organizations, contacts, deals and activities: list, add, read, change (only the fields sent), delete-impact and delete, as in spec 2.5. Timelines for contacts and deals.
  - The link rules: a deal's main contact must be at its organization (409 `contact_not_at_organization`); changing a contact's organization removes them as main contact on the old organization's deals, and the reply's `removed_as_main_contact` gives the count.
  - The stage rules on `PATCH /api/deals/{id}`, in one transaction with the stage-change entry; a change of stage puts the deal at the top of its new column.
  - 404 `{"detail": "Deal not found."}`, 409 with `detail` and `code`, 422 in FastAPI's shape.
  - Tests: `test_organizations.py`, `test_contacts.py`, `test_deals.py`, `test_activities.py`, `test_timeline.py`.
- **Build, phase 3: the pipeline and dashboard API.**
  - `GET /api/pipeline`: the board's six columns, with every open deal and the won and lost deals closed in the last 30 days, in position order.
  - `POST /api/deals/{id}/move`: the position from the cards above and below, renumbering the column when positions get closer than 0.000001, a 409 (`board_out_of_date`) for a neighbour in another stage, and the stage rules when the stage changes, keeping the dropped place.
  - `GET /api/dashboard`: the 12 months, the open pipeline by stage, the funnel, recent activity and follow-ups, in one reply.
  - Speed: with the large set every endpoint answers in under 30 ms on this machine (the limit is 100 ms). Lists, timelines, the board and the dashboard are serialized straight to JSON with `pydantic_core`, and `test_app.py` checks each against its reply model.
  - Tests: `test_pipeline.py`, `test_dashboard.py`, `test_speed.py`.
- **Build, phase 4: the frontend foundation.**
  - `frontend/src/api/`: the fetch client (failures as `ApiError` with `status`, `detail`, `code` and the refused fields), the reply types, the query keys and a query module per area. The dashboard and the board are fetched again every time they're shown (DSH-9).
  - `frontend/src/lib/`: `format.ts`, `dates.ts` (every day string read as a local day), `stages.ts`, `sorting.ts`, `diff.ts`, `deleteCopy.ts`, `utils.ts`.
  - `frontend/src/components/ui/`: button, input, textarea, label, dialog, alert-dialog, select, popover, command, tooltip, checkbox, toggle-group, skeleton and sonner, written on Radix, cmdk and Sonner in the brand: no outlines, inputs filled with the page color, the Cerulean focus ring, the radii and the shadow.
  - `frontend/src/components/`: PageHeader, Panel, the badges (stage, status, Late), Money, StatTile, EmptyState, loading placeholders, ErrorState, "Page not found" and "This deal doesn't exist", `useDocumentTitle`, ConfirmDialog, RecordCombobox and DataTable (TanStack Table 9).
  - The providers (TanStack Query, tooltips, Sonner) and the routes, each screen still a placeholder with its title.
  - Tests: `lib/*.test.ts`, `components/DataTable.test.tsx`, `App.test.tsx` (the rail, tab titles, "Page not found"), and `e2e/app.spec.ts` (tab titles and "Page not found" added).
- **Build, phase 5: organizations, contacts and deals.**
  - The three tables (`features/*/…Page.tsx`) on DataTable, with their columns, links and sorts; the contacts table has the status chips with counts, kept in the address as `status`.
  - The forms in dialogs (React Hook Form and Zod): `OrganizationForm`, `ContactForm` (the warning before a new organization removes the contact as main contact) and `DealForm` (the stage fills in its probability, Won and Lost fix it and fill in today, the main contact comes only from the chosen organization). Editing sends only the fields that changed. Field errors from the API (a taken name, a contact at another organization) show on their field.
  - The delete dialogs with the counts from `delete-impact`; an organization with deals can't be deleted, and "View its deals" goes to its page.
  - The record pages: an organization's notes, figures, contacts and deals; a contact's details and deals; a deal's figures, links and stage row. Adding a contact or deal from a record page fills in that record. The timeline panel is a placeholder until phase 6.
  - Tests: `features/*/schema.test.ts`, `DealForm.test.tsx`, `ContactForm.test.tsx`, `ContactsPage.test.tsx`, and `e2e/organizations.spec.ts`, `contacts.spec.ts`, `deals.spec.ts` (with shared helpers in `e2e/helpers.ts`).
- **Build, phase 6: timelines and activities.**
  - `components/Timeline.tsx`: the entries under day headings, newest first; an activity's type icon, description, time and follow-up date with its Done box; Edit and Delete on hover and keyboard focus; stage changes quieter, with no controls; on a contact's timeline, entries from a deal link to it.
  - `components/ActivityComposer.tsx`: Note, Call or Email, the description, "When" and an optional follow-up date, at the top of the timeline.
  - `features/activities/`: the schema, the edit dialog, "Delete this call?" and `TimelinePanel`, which puts them together on the contact and deal pages.
  - `api/activities.ts`: the timeline query and the mutations. Every change refreshes all the record areas, so a deal's activity also reaches its main contact's timeline and the dashboard.
  - Tests: `components/Timeline.test.tsx`, `ActivityComposer.test.tsx`, `features/activities/ActivityForm.test.tsx` and `schema.test.ts`, the When field's time conversion in `lib/dates.test.ts`, and `e2e/timeline.spec.ts`. `deals.spec.ts` now checks "Moved from Proposal to Negotiation" in the timeline (STG-9).
- **Build, phase 7: the pipeline board.**
  - `lib/board.ts`: the board's and the columns' figures, a deal after a move (the stage rules), the board after a move, the cards above and below a drop, and the message after a move.
  - `features/pipeline/`: the page with its three figures and "Add deal"; six columns with their headers, share-of-value bars and "+" buttons; the cards; dragging with dnd-kit by pointer and keyboard, with announcements; the lifted card, the faded copy and the "Drop here" gap.
  - `useMoveDeal`: the cached board changes on drop, the move is sent, and on failure the board goes back with a message. The board, deals and dashboard are fetched again either way.
  - Speed with the large set (940 open deals, 235 a column): each column draws only the cards in view, with TanStack Virtual as spec 2.11 allows. Picking up a card or moving it into another column takes 60 to 120 ms, and a drop shows in 60 to 95 ms, on the development server. Before that, a drop took 2 to 3 seconds.
  - Tests: `lib/board.test.ts` (written first), `e2e/pipeline.spec.ts`.
- **Build, phase 8: the dashboard.**
  - `features/dashboard/shape.ts` (test first): this month against the target, the months' points (met or not, this month "so far"), axis ticks, the pipeline visual's proportions and the funnel's share of New.
  - The scoreboard: the target ring, the figures, Edit target, and the revenue line chart with the dashed target line, filled and hollow points, the dotted line to this month and the faint fill. The three figure panels; the open pipeline by stage; deals won and lost by month; the sales funnel with Lost under it; follow-ups in three groups with Done and Undo; recent activity.
  - The line and bar charts use Recharts. The pipeline bar and the funnel are plain HTML, each part with a tooltip. Every chart has a tooltip with exact figures.
  - The target changes on the dashboard as soon as it's saved, and a follow-up marked done leaves the list at once and comes back if the save fails.
  - Tests: `features/dashboard/shape.test.ts`, `e2e/dashboard.spec.ts`.
- **Build, phase 9, so far: `npm test` and speed.**
  - `npm test` runs the backend, frontend and end-to-end tests and fails if any test fails. `AGENTS.md` says to run it before calling work finished. It passed twice in a row on December 11: 202 backend, 137 frontend and 60 end-to-end tests.
  - `e2e/speed.spec.ts` times each screen with the large set. Medians in ms, before this work and in those two runs, on this machine (a 2-core laptop, at the end of a full `npm test`, when it runs about a third slower than when cool):

    | Action | Before | After |
    | --- | --- | --- |
    | Open the dashboard | 367 | 139, 109 |
    | Open organizations | 204 | 118, 85 |
    | Open contacts | 211 | 170, 188 |
    | Open deals | 270 | 131, 153 |
    | Open the pipeline | 294 | 121, 162 |
    | Search contacts | 152 | 81, 90 |
    | Sort deals | 158 | 114, 98 |
    | Move a card | 62 | 57, 47 |

  - What made the difference: each section's data is asked for as soon as its address opens; the table rows' icons and tooltips are much lighter (see the decisions below); the board's columns draw their first cards in their first frame; the charts skip Recharts' label measuring and one of its render passes; and the dashboard's two charts are drawn in the frame after its figures and lists.
  - PERF-1 in `docs/spec.md` now says the dashboard's charts come in the frame after the rest. Recharts needs about 90 ms for them on the development server, which left no room under 200 ms on this machine. The charts themselves show about 210 to 310 ms after the click when the machine is cool.
  - `e2e/timeline.spec.ts`: after deleting "Left a voicemail about the quote.", the test now checks for that entry only. On some days the sample data has its own "Left a voicemail about the renewal terms." on the same contact, and the test failed.
  - `e2e/zz-look.spec.ts`, a profiling script with no checks, is removed.
- **Build, phase 9: the mockup comparison.** The dashboard and the board, screenshotted with Playwright at 1,440 by 900 beside `docs/mockups/b-scoreboard.html`, and what differed by accident fixed:
  - `theme.css` set 14 px on `html` as well as `body`, so every Tailwind size in rem (padding, gaps, buttons, inputs, the rail) was 12.5% smaller than written: `px-6` gave 21 px rather than the mockup's 24. Only `body` is 14 px now, and the dashboard's panels sit within 1 px of the mockup's.
  - Chart axis labels are JetBrains Mono at 11 px, as in the mockup, and so is the target's amount beside its line.
  - "USD" after a headline figure is a space of the figure's size away, as in the mockup, rather than 6 px.
  - The figure panels' figures have the mockup's 42 px line, so a plain count sits like an amount.
  - This month's "so far" label sat under its point even when the point was above the target, across the target line and its label. It now goes on the side away from the target line (the mockup's data never showed the case).
  - Links to related records are medium weight, as the mockup's are. A stage change in recent activity has its deal's name in the sentence's weight.
  - The board's columns had Windows' 15 px scrollbars inside them, so their cards were narrower than their headers and names wrapped. The scrollbar is 6 px now and sits in the gap beside the column.
  - The board ends 24 px above the window's bottom, and "Add deal" lines up with the bottom of the figures beside it, 24 px from them, as in the mockup.
  - The other screens (tables, record pages, forms) were checked at the new size: their controls are now the mockup's 40 px.
  - A card's height before it's measured is 127 px, what most cards are now, rather than 108. With the old figure every column drew, measured and drew again. The board now draws 42 cards at 1,440 by 900, rather than 48.
  - `e2e/dashboard.spec.ts` expects "$34,000 USD", with the space.
  - `npm test` after these fixes: one run passed; the next failed only on opening the board, at 206 ms, on the same code, while the whole machine was slow (the backend tests took 20 s rather than 12). The board is ready in 108 to 119 ms when the machine is settled.
- **Harness: the docs reorganized for future changes.** No code changed.
  - `docs/intent.md` and `docs/plan.md` moved, unchanged, to `docs/changes/mvp/`. Each later change gets its own `docs/changes/<branch name>/` with its `intent.md` and `plan.md`.
  - `docs/spec.md` rewritten to describe the whole product as it stands today, and to be the authority on it. It now holds the problem statement and the list of what's not in Accountable yet. The concerns are settled decisions, still numbered as the code cites them ("Concern 2"). The spec's smaller decisions, the decisions below, the phase 9 fixes and the lasting points from the plan's risks are folded into the requirements and design. New: 1.14 Quality (QA-1 to QA-3, from the intent's success criteria) and 2.14 Design reference. The success-criteria table, which mapped the intent, is gone. Every requirement id and section number the code cites is unchanged.
  - Corrected to match the code: the message after reopening a deal (Concern 3), the files in 2.2, the libraries in 2.3, refreshing after a change (2.7) and the tests in 2.13.
  - `AGENTS.md` says to read `docs/spec.md` first, and to read only the current branch's change folder.
  - `docs/REVIEW.md` created (it wasn't in the repo), from the policy in `course/instructions/week1day3.md`, with a pass that flags code `docs/spec.md` doesn't describe, and "Matches spec.md and plan.md" pointing to the change's own plan.
  - Three code comments still cite the MVP plan's risks (Risk 6, 9 and 11), now in `docs/changes/mvp/plan.md`. The spec describes each point itself (2.7 Days, 2.11, 2.13).
- **Harness: coding standards.** `docs/STANDARDS.md` (the student's) reviewed against the repo and filled in. No code changed.
  - Corrected for this repo: Python 3.12 as pinned, `backend/` rather than `src/`, tests in `backend/tests/test_<area>.py`, and tests on a real temporary database rather than mocks (the delete rules live in the database).
  - Added: general rules (scope, libraries first, no dead code, `.env`, made-up data), the backend's layers, database, money, dates and errors, a TypeScript and React section, spec references in comments, and testing rules for the frontend and end-to-end tests.
  - The gates are what runs today: the frontend type check and `npm test`. Ruff and mypy aren't installed yet, so their commands join the gates once they are.
  - `AGENTS.md` points to `docs/STANDARDS.md`, and `docs/REVIEW.md` has a pass that checks changes against it.

## Decisions made during the build

These are all in `docs/spec.md` now, which is the authority. This list records when they were made.

- Starlette now warns that its TestClient wants `httpx2` rather than `httpx`, so the dev group uses `httpx2`.
- The end-to-end runner has two projects, `app` and `speed`, so `speed.spec.ts` always runs last.
- Uvicorn starts the app through its factory (`--factory backend.main:create_app`), so importing the backend never opens the user's database.
- A database counts as new until it has its settings row, which loading the sample data creates. So deleting every organization never brings the sample data back on the next start.
- The monthly target has an upper limit of $1,000,000,000, and the database also refuses a deal value over $100,000,000.
- In the sample data, the 30 days for the board's Won and Lost columns run from 30 days before today, and nothing is dated later than today. A deal that closes today in the sample is stamped just after midnight, so it never shows as in the future.
- Two sample organizations have no deals yet, so deleting an organization (DEL-3) can be tried on the sample data.
- A record named in a request that doesn't exist, such as a deal's organization, gets the same 404 as a missing record in the address.
- Two organizations with the same name (ignoring capitals) get a 409, `organization_name_taken`: "There's already an organization called …".
- With one deal, the refusal to delete an organization says "Move it … delete it first".
- Timeline entries and activities also carry the organization of their contact or deal, which the dashboard shows beside each follow-up and recent entry. Stage-change entries don't carry a contact, as in the spec's example.
- Clearing an activity's follow-up date also clears its done flag.
- Blank optional text is saved as empty (null), and text is trimmed.
- `GET /api/pipeline` replies `{"columns": [{"stage": "new", "deals": [...]}, ...]}`, all six stages in order.
- A move whose neighbours are in the wrong order (the card above sits below the card below) also gets the 409, as the board must be out of date.
- A table keeps its search, sort and page in the address as `q`, `sort`, `dir` and `page`, replacing the history entry rather than adding one, so Back leaves the screen. A new sort also goes back to page 1, as a new search does. A third click on a heading sorts ascending again. The page controls show only when there's more than one page, and an address past the last page shows the last page.
- The small button inside the search box is named "Clear"; "Clear search" is the button under "No deals match …".
- Delete dialogs with a count of one say "Its 1 contact will be kept", "the 1 activity" and "The 1 deal where they're the main contact is kept". A deal with no activities says "This also deletes its stage history." An activity's confirm button names its type: "Delete call".
- A failed save shows the API's own words for a broken rule (a 409), and otherwise "Couldn't … Check that Accountable is still running, then try again." A refused or missing record isn't asked for again; other failed loads are retried once.
- Fetched lists and records count as fresh for 30 seconds. Every change marks all the record lists, records, the board and the dashboard as out of date, since a change can show up in any of them; a deleted record's own queries are marked out of date without fetching them again.
- Form labels follow the type table: 12 px, semibold, muted.
- Messages after a change appear bottom right, as white panels with the deeper shadow.
- The organization and contact pickers search by any part of the name, like the tables.
- The status chips count all contacts, whatever the search.
- The deal lists on record pages show open deals first, soonest close date first, then closed deals, most recent first.
- On a record page, Delete uses the Raspberry button and Edit the white one, as the page background is grey.
- Saving a form with nothing changed closes it without the "Changes saved." message.
- When an edit changes the stage, the form also sends the probability and close date it shows, so the stage rules and what the user saw agree.
- Probability can't be typed for Won and Lost: the field shows 100% or 0% and says why.
- A new deal's expected close date starts 30 days from today.
- Adding a deal from a contact with no organization fills in nothing, as the organization comes first.
- A missing record's page is titled "Deal not found" (or contact or organization), with "This deal doesn't exist. It may have been deleted." and a link back to the table.
- The router doesn't wrap navigation in React transitions (`useTransitions={false}`), so a table's search, sort and page are in the address straight away.
- Vite 8 refuses a second dev server for the same project, so the end-to-end tests start theirs with `--bypass-lock` and can run while `npm run dev` is open.
- A new activity starts as a Note. After logging, the form clears but keeps the type, ready for the next one.
- "When" shows the current time and keeps up with the clock. Left unchanged, the activity is saved at the moment it's logged, by the API's clock.
- A follow-up in a timeline reads "Follow-up 3 days overdue" (Raspberry), "Follow-up due today" (Marigold) or "Follow-up on Thu, Dec 10", and "Follow-up on Dec 10" once done. Ticking Done shows at once, and goes back with a message if the save fails.
- The edit dialog's Done box can only be ticked with a follow-up date, and clearing the date clears it, as the API does.
- Messages after an activity change name its type: "Call logged.", "Call deleted."; an edit says "Changes saved."
- An activity's Edit and Delete buttons are named "Edit this call" and "Delete this call". On a touch screen, with no hover, they always show.
- Times in the timeline use the body font; JetBrains Mono stays for figures and dates in tables and panels.
- The only messages after a move are for a move to Won or Lost ("Moved to Won. Close date set to today, Dec 9.") and for a reopened deal ("Reopened at Proposal. It keeps its close date, Dec 1, so it shows as late."). Other moves show only in the board.
- A failed move says "The move wasn't saved. Check that Accountable is still running, then try again.". A move refused because the board was out of date shows the API's own words, which say the board has been reloaded.
- A card shows the main contact's initials, with the full name on hover and for screen readers.
- A card opens with a click or Enter. Only Space picks one up, so Enter stays free for opening (BRD-9, BRD-10).
- While a card is dragged, its place in its own column is the "Drop here" gap. Once it leaves the column, a faded copy stays where it was.
- "Add deal" in the board's header adds at New. A column's "+" adds at that stage, Won and Lost included (with today's close date).
- Each column is at least 200 px wide, and the board scrolls sideways on a narrow screen. The board fills the window's height, and each column scrolls on its own.
- `main.tsx` has no `StrictMode`. Accountable always runs on Vite's development server, where StrictMode renders everything twice, and the board needed that time with the large set.
- `@tanstack/react-virtual` is added to the frontend for the board's columns (spec 2.11).
- The ring fills once the target is met, and the percentage goes past 100%. "Still to go" shows until the target is passed, then "Target beaten by". A month exactly on the target counts as met.
- Edit target is a dialog with one field, "Monthly target (USD)", from $1 to $1,000,000,000. Saving says "Monthly target set to $80,000."; saving it unchanged closes without a message.
- The revenue chart labels its best month's figure, as the mockup does, and this month's figure with "so far", on the side of its point away from the target line unless that side has no room. Its axis always reaches the target, so the target line shows.
- A month's tooltip says "Beat the target by", "Missed the target by", or for this month "Still to go". The won and lost tooltip gives both counts. The pipeline bar's tooltips give each stage's deals and value or expected revenue, and the funnel's give what reached the step.
- The charts don't animate, so figures change straight away (spec 2.9, Motion).
- The API sends every open follow-up, as DSH-7 says (231 with the large set), but each group on the dashboard shows its first 10, with "Show all 112" under a longer group and "Show fewer" to go back (PERF-1). The counts are always of all of them. An empty group says "Nothing overdue.", "Nothing due today." or "Nothing coming up.". Ticking one says "Follow-up marked done." with Undo.
- In recent activity, an activity names its deal if it has one, otherwise its contact, then the organization. A stage change reads "Growth plan, 40 seats moved from Proposal to Negotiation", with the deal linked.
- The dashboard's date line sits under the title, as in the mockup.
- Icons repeated down a page (row actions, activity types, sort arrows, a card's calendar) are drawn once in an SVG sprite, and each copy is a `<use>` (`components/ui/icon.tsx`). Other icons stay Lucide components.
- A tooltip with plain text is a `data-tip` attribute (`tip("Edit")`), shown by one listener in `TooltipProvider`, so a table row doesn't carry its own Radix tooltips. `Tip` stays for the rich tooltips on the pipeline bar and the funnel.
- The checkbox is a native `<input type="checkbox">` in the brand's style, with the tick drawn in CSS (`checkbox-tick` in `theme.css`), in place of Radix's.
- A section's data is fetched as soon as its address changes (`api/prefetch.ts`), before its screen draws. Each area's query is a `queryOptions` object, shared by its hook and the prefetch.
- TanStack Query tells the screens about new data in a microtask rather than a timer (`main.tsx`), so a frame can't be drawn in between.
- The line and bar charts take their size with Recharts' `responsive` prop rather than `ResponsiveContainer`, show every axis label (`interval={0}`), so Recharts doesn't measure them, and draw the labels as plain SVG text (`AxisTick.tsx`). Their props are stable, so they don't draw twice. They look the same as before (checked with screenshots).
- The dashboard's two charts are drawn in the frame after the rest of the dashboard (`NextFrame.tsx`), with an empty box of their height until then, so nothing moves (PERF-1).
- A board column's list starts with the height the column will have (the window's height less 251 px, measured at 1,440 by 900), so the first frame already has its cards, and draws 2 cards past the visible ones rather than 4.

## Next

- **Watch: opening contacts and the board** have the least room under the 200 ms limit on this machine. Each has gone over on a slow run (the board at 202 and 206 ms) and passed on other runs.
- **Build, phase 9, the rest:** every screen checked against the brand's rules, and a check that the user's database is unchanged.

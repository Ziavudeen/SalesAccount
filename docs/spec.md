# Accountable MVP: spec

This spec turns `docs/intent.md` into requirements and a design that can be built and tested. Where the intent leaves a choice to the designer, the choice is made here.

- Section 1 says what the MVP does, as numbered requirements (such as `STG-4`) that the plan and the tests can refer to.
- Section 2 says how it is built and how it looks.
- Section 3 maps each success criterion in the intent to the requirements and tests that cover it.

The look follows the brand skill (`.claude/skills/brand/`), which takes priority over general design guidance. Of the three mockups in `docs/mockups/`, B: Scoreboard was chosen; the choice and the reasons are at the end of this file.

## Concerns

These need an answer before the build. Each one has a recommendation, and the rest of this spec assumes the recommendation until told otherwise.

1. **There are six stages and five brand colors.** The brand gives five colors in a set order for things shown side by side, with pipeline stages as its example. The pipeline has six stages, and the fifth color, Raspberry, is the brand's alert color, which this spec also uses for late deals and overdue follow-ups.
   *Recommendation:* the four open stages take Sea Green, Marigold, Coral and Cerulean in that order. Won is Midnight and Lost is Sea Mist (grey), so they read as outcomes rather than steps. Raspberry is kept for alerts only.

2. **What the sales funnel measures.** "How much value reaches each stage" can mean (a) the open pipeline's value split by stage today, or (b) a true funnel: of the deals in play over a period, the value that got at least as far as each stage, ending at Won. Option (a) repeats the open pipeline figures.
   *Recommendation:* (b), over the deals that are open or that closed in the last 12 months. A deal has reached every stage up to its current one. A lost deal has reached the furthest open stage it was at before it was lost, which comes from its stage history. The open pipeline by stage gets its own visual beside it (`DSH-4`, `DSH-5`).

3. **Reopening a won or lost deal.** When a deal is dragged from Won or Lost back to an open stage, it keeps the close date it was given when it closed. That date is in the past, so the deal shows as late straight away.
   *Recommendation:* keep the date, let it show as late, and say so in the message after the move: "Moved to Negotiation. Set a new expected close date." Guessing a new date would hide the problem.

4. **A contact who moves to another organization.** A deal's main contact must be at the deal's organization. If a contact's organization is changed while they are the main contact on deals at the old one, that rule breaks.
   *Recommendation:* saving the change removes them as main contact on those deals. The form warns before saving: "Ana Silva is the main contact on 2 deals at Harbor & Pine Logistics. Saving removes them as main contact on those deals."

5. **Timelines follow the current main contact.** A contact's timeline includes the activities on deals where they are the main contact now. If a deal's main contact changes, its past activities move to the new contact's timeline and leave the old one's.
   *Recommendation:* accept this for the MVP. Recording the contact at the time of each activity adds data and rules that the intent doesn't ask for.

6. **One target for every month.** Because there is one target, changing it changes how every past month compares with it: a month of $55,000 beats a $50,000 target and misses a $60,000 one.
   *Recommendation:* accept this. A history of targets can come with per-person targets later.

7. **Starting it for someone non-technical.** The one command needs Node.js 24 or later and uv installed first, and the first start downloads the libraries, so it needs an internet connection once. After that it works offline.
   *Recommendation:* `docs/STATUS.md` lists the two installs with links. `npm run dev` installs everything else on its first run, says clearly what is missing if Node.js or uv isn't installed, and opens the dashboard in the browser when it's ready. The fonts are bundled with the app rather than loaded from Google Fonts, so it never needs the internet once installed.

8. **Proving the speed target.** The sample data has about 300 records, and the speed target is for a few thousand.
   *Recommendation:* add `npm run seed -- --large`, which resets the data to a larger generated set (300 organizations, 1,500 contacts, 2,000 deals and 6,000 activities). The speed tests use it, and it can be loaded to check the speed by eye. `npm run seed` on its own still loads the normal sample data.

9. **Two brand pairings are hard to read at small sizes.** Cerulean with white text has a contrast of about 4.0:1 and Raspberry with white text about 3.6:1. Small text needs 4.5:1 to meet WCAG AA. Sea Green and Marigold are too light for text on white, as the brand already says.
   *Recommendation:* each brand color gets a darker "strong" shade of the same hue for small text, links and small badges (section 2.9). The brand colors themselves are used for fills, chart marks, stage dots and large text.

## Smaller decisions

These are made in this spec without asking. Change any you disagree with.

- Every deal has a close date. A new deal's defaults to 30 days from today, or to today when it's added at Won or Lost.
- A won or lost deal's close date can be corrected by hand after the move, for a deal that closed a few days before it was marked.
- A Won deal's probability is always 100% and a Lost deal's always 0%. Only an open deal's probability can be set by hand.
- Two organizations can't have the same name, ignoring capitals.
- Deal values are whole US dollars.
- An activity stays on the contact or deal it was logged on: editing it can't move it to another record.
- Stage-change entries show in the main contact's timeline too, with the deal's activities.
- The dashboard lists every follow-up not marked done, grouped into overdue, due today and upcoming.
- Recent activity on the dashboard leaves out activities dated in the future.
- A deal added in a pipeline column goes to the top of that column. So does a deal whose stage is changed in its edit form.
- "Today" is the date on the computer Accountable runs on.
- A contact has one name field, for their full name.
- Industry is free text, with the industries already in use offered as suggestions.
- Tables search and sort in the browser and show 50 rows a page. The search, sort, page and status filter are kept in the page's address, so a refresh keeps them.
- The sample companies and people are made up. Their emails and websites use the reserved `.example` domain, so no real company is named or linked to.
- The end-to-end tests reset their own database through an endpoint that exists only when the tests start the app.

---

## 1. Requirements

### 1.1 The records

**Organization**

| Field | Rules |
|---|---|
| Name | Required, up to 200 characters, unique ignoring capitals |
| Website | Optional, up to 300 characters. Shown as a link, with `https://` added if it was typed without one |
| Industry | Optional, up to 100 characters |
| Notes | Optional, up to 5,000 characters |

**Contact**

| Field | Rules |
|---|---|
| Name | Required, up to 200 characters |
| Email | Optional, must look like an email address |
| Phone | Optional, free text up to 50 characters |
| Job title | Optional, up to 200 characters |
| Organization | Optional |
| Status | Required: Lead, Qualified or Customer. A new contact starts as Lead unless another is chosen |

**Deal**

| Field | Rules |
|---|---|
| Name | Required, up to 200 characters |
| Organization | Required |
| Main contact | Optional, and must be a contact at the deal's organization |
| Stage | Required: New, Qualified, Proposal, Negotiation, Won or Lost |
| Value | Required, whole US dollars from $0 to $100,000,000 |
| Probability of close | Whole percent from 0 to 100, set by the stage rules in 1.2 |
| Close date | Required. The expected close date while the deal is open, and the actual one once it's won or lost |

**Activity**

| Field | Rules |
|---|---|
| Type | Required: Note, Call or Email |
| Relates to | Exactly one contact or one deal, set when it's logged |
| Description | Required, up to 5,000 characters |
| When | Required date and time. Defaults to now when logging |
| Follow-up date | Optional day, with no time |
| Done | Yes or no, for an activity with a follow-up date. Starts as no |

**Stage-change entry**: the deal, the stage it moved from, the stage it moved to, and when. Accountable records these itself. Nobody can add, edit or delete one.

**Monthly sales target**: one amount in whole US dollars, at least $1.

Every record also keeps when it was created and when it last changed.

### 1.2 Stages and probability

- **STG-1** The stages, in order: New, Qualified, Proposal, Negotiation (the open stages), then Won and Lost (the closed stages).
- **STG-2** Each stage's usual probability of close: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%.
- **STG-3** A new deal takes its stage's usual probability unless another is entered for an open stage.
- **STG-4** When a deal's stage changes, whether its card is dragged or the deal is edited, its probability becomes the new stage's usual one. In the edit form, choosing a new stage fills in its usual probability, which can be changed before saving.
- **STG-5** A probability set by hand on an open deal is kept until the stage changes.
- **STG-6** A Won deal's probability is always 100% and a Lost deal's always 0%.
- **STG-7** When a deal moves to Won or Lost, its close date becomes today. In the edit form, choosing Won or Lost fills in today, which can be changed before saving.
- **STG-8** When a deal moves from Won or Lost back to an open stage, its close date stays as it was (Concern 3).
- **STG-9** Every change of stage records an entry such as "Moved from Proposal to Negotiation", with the time. Moving a card within its column, or saving a deal without changing its stage, records nothing.
- **STG-10** A deal's expected revenue is its value times its probability. Only open deals count toward the open pipeline and expected revenue.

### 1.3 Late deals

- **LATE-1** A deal is late when it's open and its close date is before today. A deal due to close today isn't late.
- **LATE-2** A late deal shows a "Late" label and its close date in the alert color: in the deals table, on its pipeline card, on its own page, and in the lists of deals on organization and contact pages.

### 1.4 Links between records

- **LNK-1** A contact can be saved with no organization.
- **LNK-2** A deal can't be saved without an organization.
- **LNK-3** A deal's main contact must be at the deal's organization. The form offers only that organization's contacts, and changing the organization clears the main contact if they aren't at the new one. The API rejects anything else.
- **LNK-4** When a contact's organization changes, they are removed as main contact on deals at their old organization. The form says how many deals first (Concern 4).
- **LNK-5** An organization's page shows its contacts and its deals. A contact's page shows their organization, the deals where they are the main contact, and their timeline. A deal's page shows its organization, its main contact and its timeline.

### 1.5 Activities, follow-ups and timelines

- **ACT-1** An activity can be logged from any contact's page or deal's page, and belongs to that contact or deal.
- **ACT-2** An activity's type, description, time, follow-up date and done flag can be edited, and an activity can be deleted.
- **ACT-3** A follow-up is due on a day. On that day it's due today; from the next day it's overdue; before that it's upcoming. It shows on the dashboard until it's marked done.
- **ACT-4** A follow-up can be marked done on the dashboard or in a timeline, and marked not done again in a timeline.
- **ACT-5** A deal's timeline holds its activities and its stage-change entries.
- **ACT-6** A contact's timeline holds the activities logged on them, plus the activities and stage-change entries of the deals where they are the main contact now (Concern 5). Entries that come from a deal show the deal's name and link to it.
- **ACT-7** Timelines are newest first: activities by their "when", stage-change entries by when they were recorded. Entries at the same moment show the most recently created first.
- **ACT-8** Stage-change entries have no edit or delete controls, and the API has no way to change them.

### 1.6 Deleting

- **DEL-1** Every delete asks first. The question names the record and says, with counts, what will happen to the records linked to it. Nothing changes until it's confirmed.
- **DEL-2** An organization that has deals can't be deleted. The dialog says how many deals it has and that they must be moved to another organization or deleted first, and links to the organization's page where they're listed.
- **DEL-3** Deleting an organization with no deals keeps its contacts, with no organization. The dialog says how many.
- **DEL-4** Deleting a contact deletes the activities logged on them. Deals where they were the main contact are kept, with no main contact. The dialog gives both counts.
- **DEL-5** Deleting a deal deletes its activities and its stage-change entries. The dialog gives the number of activities.
- **DEL-6** Deleting an activity deletes only that activity.
- **DEL-7** Deleting a record from its own page goes back to its table.

### 1.7 Tables

- **TBL-1** Organizations, Contacts and Deals each have a table with a search box, column headings that sort when clicked (once for ascending, again for descending), an Add button, and Edit and Delete on every row. A record's name opens its page.
- **TBL-2** Search matches any part of the fields below, ignoring capitals, and updates as you type.
- **TBL-3** The columns:

| Table | Columns | Search covers | Starts sorted by |
|---|---|---|---|
| Organizations | Name, Industry, Website, Contacts, Open deals, Open pipeline | Name, industry, website | Name, A to Z |
| Contacts | Name, Status, Organization, Job title, Email, Phone | Name, organization, job title, email, phone | Name, A to Z |
| Deals | Name, Organization, Main contact, Stage, Value, Probability, Expected revenue, Close date | Name, organization, main contact, stage | Close date, soonest first |

- **TBL-4** Stage sorts in pipeline order and status in the order Lead, Qualified, Customer. Empty values sort last either way.
- **TBL-5** A table shows 50 rows a page, with the number of matching records and controls for the next and previous page. A new search goes back to the first page.
- **TBL-6** Contacts can be filtered by status: All, Leads, Qualified or Customers, each with its count. The filter and the search work together.
- **TBL-7** Adding and editing happen in a form in a dialog. Adding a contact or deal from an organization's page fills in the organization. Adding a deal from a contact's page fills in the contact and their organization.

### 1.8 Pipeline board

- **BRD-1** The board has one column per stage, in stage order. Each open stage's column shows all the open deals at that stage. The Won and Lost columns show only the deals whose close date is no more than 30 days before today.
- **BRD-2** A card shows the deal's name, organization, value, probability, close date and main contact. A late card shows the "Late" label.
- **BRD-3** Dragging a card to another column changes the deal's stage, with the rules in 1.2, and the card stays where it was dropped in that column.
- **BRD-4** Dragging a card up or down its own column changes its place.
- **BRD-5** The order of the cards in each column is saved, so it's the same after a refresh or a restart.
- **BRD-6** The board shows the number, total value and expected revenue of all open deals. Each column shows the number, total value and expected revenue of its own cards.
- **BRD-7** When a card is dropped, the card and every figure change straight away, before the server replies. If the save fails, the card goes back and a message says the move wasn't saved.
- **BRD-8** Each column has a button to add a deal at that stage. The new deal goes to the top of the column.
- **BRD-9** Clicking a card opens the deal's page.
- **BRD-10** Cards can be moved with the keyboard too: Space to pick up, the arrow keys to move, Space to drop, Escape to cancel.

### 1.9 Dashboard

- **DSH-1** The dashboard is the landing page, at `/`.
- **DSH-2** This month: revenue won, deals won, the target, progress toward the target as a percentage (which can pass 100%), how much is still to go or by how much the target is beaten, and how many days are left in the month.
- **DSH-3** The last 12 months (this month and the 11 before it): revenue won each month as a line chart, with the target as a line across it; and deals won and lost each month as a bar chart. A won or lost deal counts in the month of its close date.
- **DSH-4** The open pipeline: the number of open deals, their total value and their expected revenue, and the same three figures for each open stage, shown as a visual of the pipeline.
- **DSH-5** The sales funnel (Concern 2): for the deals that are open or that closed in the 12 months of DSH-3, the number and value of deals that reached each stage from New to Won. Lost deals are shown beside it, with their number and value.
- **DSH-6** Recent activity: the 10 most recent activities and stage-change entries across all records, leaving out activities dated in the future. Each one links to its contact or deal.
- **DSH-7** Follow-ups: every follow-up not marked done, in three groups: overdue (oldest first), due today, and upcoming (soonest first). Each one shows its type, description, contact or deal, and due date, links to its record, and can be marked done there.
- **DSH-8** The monthly target can be changed from the dashboard, and the figures that use it change straight away.
- **DSH-9** The figures come from the database each time the dashboard is shown, so they reflect every change made elsewhere, such as a deal marked won or a new follow-up.

### 1.10 Monthly target

- **TGT-1** There is one monthly sales target in US dollars, the same for every month. It's changed from the dashboard (DSH-8). The sample data sets it to $60,000.

### 1.11 Sample data

- **SMP-1** The sample data is loaded when the database is new, on the first start, and by `npm run seed`, which replaces all the data.
- **SMP-2** It belongs to a small B2B software company that sells subscriptions and implementation work to other companies.
- **SMP-3** Its size and shape:
  - **20 organizations** across at least 8 industries, such as logistics, healthcare, retail, financial services, manufacturing, education, hospitality and professional services, each with a website and some with notes.
  - **60 contacts**: about 24 leads, 16 qualified and 20 customers, with job titles that fit a B2B sale. About 6 have no organization. The customers are at organizations that have won deals.
  - **45 deals** from about $5,000 to $150,000, named for what's being sold (such as "Growth plan, 40 seats", "Implementation package" or "Annual renewal"):
    - 16 won over the past 12 months, at least one in most months, 3 of them in the last 30 days, and this month's won revenue between 40% and 80% of the target;
    - 8 lost over the past 12 months, 2 of them in the last 30 days, lost at different stages;
    - 21 open: 5 New, 6 Qualified, 5 Proposal and 5 Negotiation. 4 of them are late, and the rest are expected to close over the next 4 months.
  - **A monthly target of $60,000** that at least 4 of the past 12 months beat and at least 4 miss.
  - **A stage history** for every deal that has moved, consistent with its stage now and with how far each lost deal got.
  - **150 activities** on contacts and deals over the past 12 months: notes, calls and emails written the way a salesperson would write them. Among them, 3 follow-ups are due today, 6 are due in the next two weeks, 4 are overdue and about 15 are done.
- **SMP-4** Every date is relative to the day the data is loaded, so it looks current whenever it's loaded or reset. The data is generated the same way every time, with a fixed random seed, so the tests can rely on it.
- **SMP-5** `npm run seed -- --large` loads a larger generated set of the same shape for the speed tests: 300 organizations, 1,500 contacts, 2,000 deals and 6,000 activities (Concern 8).

### 1.12 Running, keeping data and resetting

- **RUN-1** `npm run dev` starts the backend and the frontend together and opens the dashboard in the browser. It works the same on Mac, Linux and Windows.
- **RUN-2** Once installed, Accountable needs no internet connection. It makes no calls to outside services, and its fonts are bundled.
- **RUN-3** Every change is saved to the database file as soon as it's made, so it's there after a browser refresh and after a restart.
- **RUN-4** `npm run seed` resets the data to the sample data. It works whether or not the app is running; an open browser shows the new data when it's refreshed.
- **RUN-5** `npm test` runs every test, needs nothing else running, and never changes the user's data.

### 1.13 Speed

- **PERF-1** With the large data set loaded, on a typical laptop: each screen shows its data within about 200 ms of opening it; search results update within 200 ms of typing; a sort takes under 200 ms; and a pipeline move updates the card and the figures within 200 ms. On the dashboard, this is its figures and lists: its two charts are drawn in the frame after them, as Recharts needs about 90 ms more for them on the development server (changed during phase 9).
- **PERF-2** With the large data set, every API request is answered in under 100 ms, which leaves the browser the rest of the 200 ms.

### 1.14 Not in the MVP

As the intent says: sign-in, user accounts or several users; dark mode or a phone layout; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; more than one sales target; tags or custom fields; changing the pipeline stages; importing or exporting data. The intent's open questions (sign-in, sharing, per-person targets) are for later, and nothing in this design blocks them.

---

## 2. Design

### 2.1 Overview

```
Browser: React app (Vite dev server, port 5173)
   │   /api/* requests, passed on by Vite's proxy
   ▼
FastAPI backend (port 8000)
   │   SQLAlchemy Core
   ▼
SQLite file: backend/data/accountable.db
```

The backend owns the rules: validation, the stage rules, deleting, timelines, the board's 30-day window, card order and every dashboard figure. The frontend owns display: searching, sorting and paging lists it has loaded, the late label, the board's totals, and updating the board straight away when a card moves.

### 2.2 Files

```
package.json              npm workspaces ["frontend"], and the commands
pyproject.toml, uv.lock   the backend's Python project
scripts/dev.mjs           npm run dev: checks Node.js and uv, installs if needed, starts both, opens the browser
backend/
  main.py                 the FastAPI app: routers, startup (create tables, load sample data if new)
  config.py               settings from environment variables
  db.py                   engine, table definitions (SQLAlchemy Core), SQLite settings
  clock.py                today() and now(), replaceable in tests
  rules.py                stages, probabilities, late deals, follow-up groups: pure functions
  schemas.py              Pydantic request and response models
  services/               one module per area: organizations, contacts, deals, activities,
                          timeline, pipeline, dashboard, settings
  routers/                one module per area, thin: check the request, call the service, reply
  seed.py                 sample data and the large data set: python -m backend.seed [--large]
  tests/                  pytest
frontend/
  package.json, vite.config.ts, index.html
  src/
    main.tsx, App.tsx     routes and providers
    api/                  the fetch client and TanStack Query hooks for each area
    components/           AppShell, Sidebar, PageHeader, DataTable, ConfirmDialog, StatTile,
                          StageBadge, StatusBadge, LateBadge, Money, Timeline,
                          ActivityComposer, RecordCombobox, EmptyState
    features/             dashboard/, organizations/, contacts/, deals/, pipeline/
    lib/                  format.ts, stages.ts, dates.ts, board.ts: pure helpers
    styles/theme.css      brand tokens and fonts for Tailwind
    (unit tests sit beside the code as *.test.ts and *.test.tsx)
e2e/
  playwright.config.ts, global-setup.ts, fixtures.ts, *.spec.ts
```

### 2.3 Libraries

Popular, well-supported libraries, as `docs/TECH_STACK.md` asks.

| Need | Library |
|---|---|
| Routes | React Router |
| Server data, caching, updating the board before the server replies | TanStack Query |
| Tables: search, sort, paging | TanStack Table |
| Charts | Recharts |
| Drag and drop on the board | dnd-kit (`@dnd-kit/core`, `@dnd-kit/sortable`) |
| Forms and validation | React Hook Form with Zod |
| Styling | Tailwind CSS |
| Dialogs, menus, popovers, selects, tooltips, checkboxes | Radix UI, through shadcn/ui components restyled to the brand |
| Searchable select for organizations and contacts | cmdk (the shadcn/ui combobox) |
| Messages after an action | Sonner |
| Icons | Lucide |
| Dates | date-fns |
| Fonts, bundled for offline use | Fontsource: Instrument Sans, Instrument Serif, JetBrains Mono |
| Frontend tests | Vitest, Testing Library, jsdom |
| End-to-end tests | Playwright Test, with the installed Google Chrome |
| Backend | FastAPI, Uvicorn, SQLAlchemy 2 (Core only), Pydantic 2 |
| Backend tests | pytest, with FastAPI's TestClient (httpx) |

### 2.4 Database

The SQLite file is `backend/data/accountable.db`; `ACCOUNTABLE_DB_PATH` points elsewhere. Each connection turns on foreign keys (`PRAGMA foreign_keys = ON`) and uses WAL mode. The tables are created with `metadata.create_all`. The SQL is kept portable, with no SQLite-only functions in queries, so moving to Supabase's Postgres later is a change of connection plus migrations. Until then there are no migrations: after a change to the tables, `npm run seed` rebuilds them.

| Table | Columns |
|---|---|
| `organizations` | `id`, `name` (unique index on `lower(name)`), `website`, `industry`, `notes`, `created_at`, `updated_at` |
| `contacts` | `id`, `name`, `email`, `phone`, `job_title`, `organization_id` → organizations, ON DELETE SET NULL, `status` (`lead`, `qualified`, `customer`), `created_at`, `updated_at` |
| `deals` | `id`, `name`, `organization_id` → organizations, NOT NULL, ON DELETE RESTRICT, `contact_id` → contacts, ON DELETE SET NULL, `stage` (`new`, `qualified`, `proposal`, `negotiation`, `won`, `lost`), `value` (integer dollars, 0 or more), `probability` (integer, 0 to 100), `close_date`, `position` (real number: the card's place in its column), `created_at`, `updated_at` |
| `activities` | `id`, `type` (`note`, `call`, `email`), `contact_id` → contacts, ON DELETE CASCADE, `deal_id` → deals, ON DELETE CASCADE, `description`, `occurred_at`, `follow_up_date`, `follow_up_done`, `created_at`, `updated_at`. A CHECK makes exactly one of `contact_id` and `deal_id` set |
| `stage_changes` | `id`, `deal_id` → deals, ON DELETE CASCADE, `from_stage`, `to_stage`, `changed_at` |
| `settings` | One row: `id` (always 1), `monthly_target` (integer dollars, at least 1) |

Indexes: every foreign key, `deals (stage, position)`, `deals (close_date)`, `activities (occurred_at)`, `activities (follow_up_done, follow_up_date)`, `stage_changes (changed_at)`.

The database enforces what it can: the foreign keys and what happens on delete, the allowed values, the ranges, and the one-of-contact-or-deal check. The services enforce the rest inside one transaction per request: the main contact being at the deal's organization, probability and close dates on a stage change, and the stage-change entries.

Times are stored in UTC. Close dates and follow-up dates are plain days.

### 2.5 API

JSON under `/api`. Days are `YYYY-MM-DD`; times are ISO 8601 in UTC, ending in `Z`; money is whole dollars as integers; probability is a whole number. Stages, statuses and activity types use the lowercase ids from the database; the frontend shows the names.

| Request | What it does |
|---|---|
| `GET /api/organizations` | Every organization, with its number of contacts, number of open deals and open pipeline value |
| `POST /api/organizations` | Add one |
| `GET /api/organizations/{id}` | One organization, with its contacts and deals |
| `PATCH /api/organizations/{id}` | Change one |
| `GET /api/organizations/{id}/delete-impact` | `{ "can_delete": false, "deal_count": 3, "contact_count": 4 }` |
| `DELETE /api/organizations/{id}` | Delete one. 409 if it has deals |
| `GET /api/contacts` | Every contact, with their organization's id and name |
| `POST /api/contacts` | Add one |
| `GET /api/contacts/{id}` | One contact, with their organization and the deals where they're the main contact |
| `PATCH /api/contacts/{id}` | Change one. A change of organization also clears them as main contact on deals at the old one (LNK-4), and the reply says how many |
| `GET /api/contacts/{id}/delete-impact` | `{ "activity_count": 6, "deal_count": 2 }` |
| `DELETE /api/contacts/{id}` | Delete one |
| `GET /api/contacts/{id}/timeline` | The contact's timeline (ACT-6) |
| `GET /api/deals` | Every deal, with its organization's and main contact's id and name |
| `POST /api/deals` | Add one, at the top of its stage's column |
| `GET /api/deals/{id}` | One deal, with its organization and main contact |
| `PATCH /api/deals/{id}` | Change one, with the stage rules |
| `POST /api/deals/{id}/move` | Move a card on the board (below) |
| `GET /api/deals/{id}/delete-impact` | `{ "activity_count": 5 }` |
| `DELETE /api/deals/{id}` | Delete one, with its activities and stage history |
| `GET /api/deals/{id}/timeline` | The deal's timeline (ACT-5) |
| `POST /api/activities` | Log an activity on a contact or a deal |
| `PATCH /api/activities/{id}` | Change one, including marking it done |
| `DELETE /api/activities/{id}` | Delete one |
| `GET /api/pipeline` | The board's cards, by column |
| `GET /api/dashboard` | Every dashboard figure in one reply |
| `GET /api/settings`, `PUT /api/settings` | Read or change `{ "monthly_target": 60000 }` |

A deal, as the deals list returns it:

```json
{
  "id": 17,
  "name": "Growth plan, 40 seats",
  "organization": { "id": 3, "name": "Harbor & Pine Logistics" },
  "contact": { "id": 12, "name": "Ana Silva" },
  "stage": "proposal",
  "value": 48000,
  "probability": 50,
  "close_date": "2027-01-15",
  "position": 3.0,
  "created_at": "2026-10-02T14:05:00Z",
  "updated_at": "2026-11-20T09:41:00Z"
}
```

A timeline entry is either an activity or a stage change:

```json
{ "kind": "activity", "id": 88, "type": "call", "description": "Walked through pricing for 40 seats. Wants a revised quote.",
  "occurred_at": "2026-12-07T15:30:00Z", "follow_up_date": "2026-12-10", "follow_up_done": false,
  "contact": null, "deal": { "id": 17, "name": "Growth plan, 40 seats" } }

{ "kind": "stage_change", "id": 301, "from_stage": "proposal", "to_stage": "negotiation",
  "occurred_at": "2026-12-05T10:12:00Z", "deal": { "id": 17, "name": "Growth plan, 40 seats" } }
```

The dashboard reply:

```json
{
  "today": "2026-12-08",
  "monthly_target": 60000,
  "months": [ { "month": "2026-01", "revenue_won": 72000, "deals_won": 2, "deals_lost": 1 } ],
  "open_pipeline": {
    "deal_count": 21, "value": 1032000, "expected_value": 391250,
    "by_stage": [ { "stage": "new", "deal_count": 5, "value": 180000, "expected_value": 18000 } ]
  },
  "funnel": {
    "stages": [ { "stage": "new", "deal_count": 45, "value": 2400000 } ],
    "lost": { "deal_count": 8, "value": 310000 }
  },
  "recent_activity": [ "timeline entries, each with its contact or deal" ],
  "follow_ups": { "overdue": [], "today": [], "upcoming": [] }
}
```

`months` has 12 entries, oldest first, and the last one is this month. The frontend works out progress, the amount to go and the days left from `today`, `monthly_target` and this month's entry.

**Changing a deal.** `PATCH` takes only the fields that changed. When the stage changes: the probability is the one sent, or the new stage's usual one if none was sent, and always 100 for Won and 0 for Lost; the close date is the one sent, or today if none was sent and the new stage is Won or Lost; the deal goes to the top of its new column; and a stage-change entry is recorded. The edit form sends the probability and close date it filled in, so what the user sees is what's saved.

**Moving a card.** `POST /api/deals/{id}/move` takes `{ "stage": "won", "above_id": 12, "below_id": 40 }`, naming the cards now above and below it (`null` at the top or bottom of the column). Its new position is halfway between theirs, one less than the card below when it's at the top, and one more than the card above when it's at the bottom. If two positions get closer than 0.000001, the column is renumbered 1, 2, 3 and so on. A neighbour that isn't in that stage gets a 409, and the board reloads. If the stage changed, the stage rules apply as for `PATCH`, except that the card keeps the place it was dropped in.

**Errors.** 404 for a record that doesn't exist: `{ "detail": "Deal not found." }`. 409 for a broken rule, with a message that can be shown as it is: `{ "detail": "Harbor & Pine Logistics has 3 deals. Move them to another organization or delete them first.", "code": "organization_has_deals" }`. 422 for invalid input, in FastAPI's usual shape. The forms check the same rules first, so the user normally sees a message by the field before anything is sent.

**Tests only.** `POST /api/test/reset` with `{ "size": "sample" }` or `{ "size": "large" }` reloads the data. The route exists only when `ACCOUNTABLE_TEST_MODE=1`, which only the test setup sets.

### 2.6 Backend rules in detail

- **Dates.** `clock.today()` is the computer's local date and `clock.now()` the time in UTC. Services get today from the clock, and the tests replace it with a fixed date.
- **Monthly figures and the funnel** are worked out in Python from one query each, which keeps the SQL portable and is quick at a few thousand deals.
- **The funnel.** A deal counts if it's open or its close date falls in the dashboard's 12 months. An open or won deal has reached every stage up to its own; won deals reach all five funnel steps. A lost deal has reached the furthest open stage in its stage history; one with no history has reached New.
- **Timelines** come from two queries, one for activities and one for stage changes, merged and sorted in Python. A timeline is returned whole.
- **Follow-up groups** use `rules.follow_up_group(follow_up_date, today)`, which returns `overdue`, `today` or `upcoming`.
- **The board** returns the open deals and the deals closed on or after 30 days before today, sorted by position within each stage.
- **Sample data** lives in `backend/seed.py`: hand-written lists of organizations, people, deal names and activity descriptions, with dates and values drawn from a fixed random seed. It checks its own counts (SMP-3) as it loads. Seeding clears every table and loads the data in one transaction, without deleting the file, so a running app sees the new data.

### 2.7 Frontend

**Routes**

| Path | Screen |
|---|---|
| `/` | Dashboard |
| `/organizations`, `/organizations/:id` | Organizations table, an organization's page |
| `/contacts`, `/contacts/:id` | Contacts table (`?status=lead` and so on), a contact's page |
| `/deals`, `/deals/:id` | Deals table, a deal's page |
| `/pipeline` | Pipeline board |
| anything else | "Page not found", with a link to the dashboard |

The browser tab's title names the screen, such as "Deals · Accountable" or "Harbor & Pine Logistics · Accountable".

**Data.** TanStack Query loads and caches each list, record, timeline, the board and the dashboard. Every change invalidates what it affects: saving a deal refreshes the deals list, the board, the dashboard, its organization and its main contact. The tables load the whole list once and search, sort and page it in the browser with TanStack Table.

**Moving a card.** On drop, the frontend updates the cached board at once: the card's stage, place, probability and (for Won and Lost) close date. `lib/board.ts` works out the board's and the columns' figures from the cards, so they change in the same moment. The request is sent next. If it fails, the board goes back to how it was and a message says the move wasn't saved. Either way, the board, the deals list and the dashboard are refreshed afterwards.

**Forms** use React Hook Form with Zod schemas that repeat the backend's rules. An edit sends only the fields that changed. The stage list and usual probabilities are defined once in `lib/stages.ts` and once in `backend/rules.py`, and both have a test that checks them against the table in STG-2.

### 2.8 Screens

The screens follow the chosen mockup, B: Scoreboard (`docs/mockups/b-scoreboard.html`).

**App shell.** A Midnight rail down the left, 96 px wide, with the Accountable mark at the top and the five sections below it in the intent's order: Dashboard, Organizations, Contacts, Deals, Pipeline. Each section is an icon with a short label under it, in `on-dark-muted`. The current section has a Sea Green icon, a white label and a faint Sea Green background. The main area sits on the page background with 36 px of space around it. Each screen starts with its title and, on the right, its main action, such as "Add deal". There is no bar or line across the top of the page.

**Dashboard.** From the top:

1. The title "Dashboard" and a short accent line in Instrument Serif with today's date, such as "Wednesday, December 9".
2. **The scoreboard**: one Midnight panel across the full width, the dashboard's one bold element.
   - On the left, "Revenue won in December": a ring showing progress toward the target, with the percentage in its middle; the revenue won so far with "USD"; "of the $60,000 monthly target"; two small figures, "Still to go" and "Days left" ("Target beaten by" and the amount once it's passed); and an "Edit target" button that opens a small form to change the target.
   - On the right, **Revenue won by month**: a line chart of the 12 months, with the target as a labelled dashed line. A month's point is filled when it met the target and hollow when it didn't. The current month's point is joined by a dotted line and labelled with its figure and "so far".
3. Three figure panels: **Deals won this month** (the count, and what they're worth), **Open pipeline** (the total value of open deals in USD, and how many there are) and **Expected revenue** (in USD, and its share of the open value).
4. **Open pipeline by stage**, across the full width: one bar split into the four open stages in proportion to their value, with a thinner bar under it showing the expected revenue on the same scale. Under the bars, each stage's name, number of deals, value and expected revenue.
5. **Deals won and lost by month**, a bar chart, beside the **Sales funnel**: a bar for each step from New to Won, centred so they narrow like a funnel, with the number of deals, the value and the share of New's value that reached it. Lost is shown under it, with its number and value.
6. **Follow-ups**, across seven-twelfths of the width, in the three groups of DSH-7, each with its count. Each row has a checkbox to mark it done (with Undo in the message that follows), the type icon, the description cut to one line, the contact or deal with its organization, and the due date: "3 days overdue", "Due today" or "Thu, Dec 10". Beside it, **Recent activity**: the last 10 entries, each with its icon, its text, its record and how long ago it happened.

Every chart has a tooltip with its exact figures, and its axes and labels say what's measured, so reading it doesn't rely on color.

**Organizations table, Contacts table, Deals table.** The search box is at the top left of the table's panel, with the result count beside it ("312 deals"). The Contacts table has the status filter as a row of chips beside the search. Each row ends with Edit and Delete icon buttons, with tooltips. Numbers, money and dates are right-aligned in JetBrains Mono. A search with no results says "No deals match 'harbor'" with a button to clear the search.

**An organization's page.** The name, industry, website link, Edit and Delete at the top. A panel with the notes. The open pipeline value and expected revenue across its deals. A Contacts panel (name, job title, status, email) with "Add contact", and a Deals panel (name, stage, value, close date, Late) with "Add deal".

**A contact's page.** The name, status, job title and organization at the top, with Edit and Delete. A details panel with email (a mailto link), phone and organization. A panel of the deals where they're the main contact, with "Add deal". The timeline takes the wider column.

**A deal's page.** The name, stage, Late label if late, Edit and Delete at the top. Its value, probability, expected revenue and close date as four figures. Its organization and main contact as links. A row showing the six stages with the current one marked, for display only. The timeline takes the wider column.

**Timeline.** At the top, a form to log an activity: Note, Call or Email as a three-way switch, the description, "When" (now unless changed) and an optional follow-up date. Below, the entries, newest first, under day headings ("Today", "Yesterday", "Thursday, December 3"). An activity shows its type icon, description, time, and its follow-up date with a Done checkbox if it has one; its Edit and Delete appear on hover and on keyboard focus. A stage-change entry shows "Moved from Proposal to Negotiation" in a quieter style, with no controls. Entries from a deal show the deal's name as a link.

**Pipeline.** The header has three small figure panels, "Open deals 21", "Open value (USD) $1,032,000" and "Expected revenue (USD) $468,075", and an "Add deal" button. Six columns fill the width, each at least 200 px; on a narrow screen the board scrolls sideways.

- **Column headers** are rounded panels in the stage's tint: Midnight with white text for Won and Sea Mist for Lost. Each has the stage's name, its count, a "+" button, its total value, and its expected revenue. Open stages also have a thin bar showing the column's share of the open value. The Won and Lost headers say "Closed in the last 30 days".
- **Cards** are white, under the header on the page background. Each shows the organization (small and muted), the deal's name (two lines at most), its value, its probability in a small chip in the stage's tint, the main contact's initials, and the close date with a calendar icon. A late card adds the "Late" label and shows its date in the alert color.
- **Columns** scroll on their own, so the board fits the window.
- **While a card is dragged**, it lifts with a slight tilt and a deeper shadow. Its old place stays as a faded copy, and the place where it will land shows as a dashed gap labelled "Drop here". The dashed edge marks the drop point only; panels and cards stay without outlines.
- **After a move to Won or Lost**, a message says "Moved to Won. Close date set to today, Dec 9."

**Forms.** In dialogs, with every field labelled, required ones marked, and the message under the field:

- Organization: Name, Website, Industry (with suggestions), Notes.
- Contact: Name, Email, Phone, Job title, Organization (searchable, with "No organization"), Status.
- Deal: Name, Organization (searchable), Main contact (only that organization's contacts, with "No main contact", and disabled until an organization is chosen), Stage, Value (USD), Probability (%) (filled in from the stage, and fixed for Won and Lost), and the close date, labelled "Expected close date" while open and "Close date" once won or lost.
- Activity (when editing): Type, Description, When, Follow-up date, Done.

**Delete dialogs.**

- An organization with deals: "Harbor & Pine Logistics can't be deleted yet". "It has 3 deals. Move them to another organization or delete them first." Buttons: "View its deals" and "Close".
- An organization without deals: "Delete Harbor & Pine Logistics?" "Its 4 contacts will be kept, with no organization. This can't be undone." Buttons: "Cancel" and "Delete organization".
- A contact: "Delete Ana Silva?" "This also deletes the 6 activities logged on this contact. The 2 deals where they're the main contact are kept, with no main contact. This can't be undone."
- A deal: "Delete Growth plan, 40 seats?" "This also deletes its 5 activities and its stage history. This can't be undone."
- An activity: "Delete this call?" "This can't be undone."

Counts of zero leave their sentence out.

**Loading and errors.** Screens show grey placeholder shapes while loading, which locally is rarely seen. A failed request shows a message: "Couldn't save the deal. Check that Accountable is still running, then try again." A record that doesn't exist shows "This deal doesn't exist. It may have been deleted." with a link back to the table.

### 2.9 Look: the brand applied

**Colors**

| Token | Value | Used for |
|---|---|---|
| `page` | `#F0F4F5` | Page background |
| `panel` | `#FFFFFF` | Panels, cards, dialogs |
| `ink` | `#073B4C` Midnight | Text; the Won stage; Won bars; the rail and the scoreboard's background |
| `ink-muted` | `#4A6B77` | Secondary text, labels, chart axes (5.2:1 on the page background) |
| `line` | `#DDE6E9` | Dividers between table rows, chart grid lines |
| `sea-green` | `#06D6A0` | Primary buttons (Midnight text), the New stage, the revenue chart |
| `sea-green-strong` | `#037A5C` | Sea Green text on light backgrounds, chart lines |
| `marigold` | `#FFC145` | The Qualified stage, "due today" marks |
| `marigold-strong` | `#8A5A00` | Marigold text on light backgrounds |
| `coral` | `#F78C6B` | The Proposal stage |
| `coral-strong` | `#B4471F` | Coral text on light backgrounds |
| `cerulean` | `#118AB2` | The Negotiation stage, information, focus rings |
| `cerulean-strong` | `#0B6E8F` | Links and small Cerulean text |
| `raspberry` | `#EF476F` | Alerts: late deals, overdue follow-ups |
| `raspberry-strong` | `#D12A57` | The "Late" label and Delete buttons (white text), small alert text |
| `sea-mist` | `#CDD8DB` | The Lost stage; text on Midnight |
| `on-dark-muted` | `#A9BFC6` | Secondary text on Midnight: the rail's labels, the scoreboard's labels and chart axes (6.2:1) |
| `dark-grid` | `#22566A` | Grid lines on the scoreboard's chart |
| `coral-chart` | `#EE7752` | Proposal in charts: a little deeper than Coral, so it can be told apart from Marigold |
| `lost-chart` | `#A9BCC2` | Lost in charts: a darker Sea Mist that shows up on white |

Each brand color also has a light tint, about 15% of the color on white, for badge, chip and column-header backgrounds, with the strong shade as the text on it. Every pairing of text and background meets 4.5:1.

**Midnight surfaces.** The rail and the scoreboard have Midnight backgrounds in an otherwise light app, with white and Sea Mist text, as the brand gives for dark backgrounds. The Won column's header is Midnight too. Nothing else is dark.

**Stages and statuses**

| | Dot, bar or column mark | Badge |
|---|---|---|
| New | Sea Green | Sea Green tint, Sea Green strong text |
| Qualified | Marigold | Marigold tint, Marigold strong text |
| Proposal | Coral | Coral tint, Coral strong text |
| Negotiation | Cerulean | Cerulean tint, Cerulean strong text |
| Won | Midnight | Midnight, white text |
| Lost | Sea Mist | Sea Mist, Midnight text |
| Lead, Qualified, Customer | Sea Green, Marigold, Coral, the brand's order | Tint with strong text |
| Late, overdue | Raspberry | Raspberry strong, white text |
| Due today | Marigold | Marigold tint, Marigold strong text |

**Type**

| Role | Font | Size and weight |
|---|---|---|
| Screen title | Instrument Sans | 28 px, semibold |
| Dashboard accent line | Instrument Serif, italic | 22 px |
| Panel title | Instrument Sans | 16 px, semibold |
| Body text, table cells | Instrument Sans | 14 px, regular |
| Labels, column headings | Instrument Sans | 12 px, semibold, muted |
| Scoreboard figure | JetBrains Mono | 36 px, semibold, tabular figures |
| Dashboard figures | JetBrains Mono | 30 px, semibold, tabular figures |
| Money, counts, percentages, dates in tables and on cards | JetBrains Mono | 13 px, medium |

Instrument Serif is used only for the dashboard's accent line.

**Shape and depth.** The scoreboard has 24 px corners, panels 16 px, column headers 14 px, cards 12 px, buttons and inputs 10 px, badges fully round. Panels and cards have no outline; they stand off the page with a soft shadow (`0 1px 2px rgba(7, 59, 76, 0.04), 0 4px 16px rgba(7, 59, 76, 0.06)`). Inputs are filled with the page color instead of outlined. A dragged card has a deeper shadow.

**What the brand rules out.** No outlines on panels or cards. No border on one edge of a panel or card, so a card's stage or lateness is never shown as a colored stripe down its side: it's shown with a dot or a label. No line across the top of the page or under the screen title. One gradient only: a faint Sea Green fill under the revenue line.

**Charts.** Bars and areas use the stage colors as fills, with `coral-chart` for Proposal and `lost-chart` for Lost. Every stage in a chart is labelled by name, so no stage relies on its color alone. Segments of the same bar have a 3 px gap between them. Bars are rounded only at their data end.

- **On the scoreboard**, the revenue line is Sea Green at 2.5 px on Midnight (6.4:1), the target is a dashed Sea Mist line labelled "Target $60k", and the axes are `on-dark-muted` with `dark-grid` grid lines.
- **On white panels**, lines use the strong shades at 2.5 px so they stand out, and grid lines are `line`.
- **Everywhere**, grid lines are horizontal only, and tooltips are white panels with the shadow.

**Motion.** Hovers and dialogs take 150 to 200 ms. Cards settle into place when dropped. Figures change straight away, never held back by an animation. With "reduce motion" set on the computer, movement is cut to fades.

**Using it without a mouse.** Every control can be reached and used with the keyboard and has a visible Cerulean focus ring. Icon buttons have names for screen readers. The board's keyboard moves are announced.

**Screen size.** Designed for laptop and desktop screens from 1,280 px wide, and usable from 1,024 px.

### 2.10 Words and formats

- **Money** always has its $ sign and whole dollars: `$48,000`. Chart axes use short forms: `$50k`, `$1.2M`. Headline figures, on the dashboard's tiles and the board's header, add a small "USD" after the amount. Expected revenue is rounded to whole dollars for display.
- **Percentages**: `75%`.
- **Dates**: `Dec 8` in the current year and `Jan 15, 2027` otherwise; times as `2:30 PM`. Recent activity uses "5 min ago", "2 hours ago", "Yesterday", then the date.
- **Labels** are short and in sentence case: "Add deal", "Log activity", "Mark done", "Edit target", "Save", "Cancel". Stage and status names are capitalized: New, Negotiation, Lead, Customer.
- **Messages** are plain and short, with no exclamation marks: "Deal added.", "Changes saved.", "Contact deleted.", "Moved to Won. Close date set to today, Dec 9."
- **Empty states** say what's missing and offer the action: "No contacts at this organization yet." with "Add contact".

### 2.11 Speed

- Each API request makes one or two queries, never one per row, and the indexes in 2.4 cover the filters and joins.
- Each table loads its whole list once, then searches, sorts and pages in memory. Only 50 rows are drawn at a time.
- The dashboard is one request.
- The board's cards are memoized, so a move redraws only the cards that changed. If drag and drop is slower than 200 ms with the large data set, each column draws only the cards in view (TanStack Virtual). The speed test decides.

### 2.12 Commands and settings

| Command | What it does |
|---|---|
| `npm run dev` | Checks for Node.js 24+ and uv, installs the libraries if they're missing, starts the backend (with reload) and the frontend together, and opens the dashboard in the browser. Ctrl+C stops both |
| `npm run seed` | Resets the data to the sample data |
| `npm run seed -- --large` | Resets the data to the large generated set |
| `npm test` | Runs the backend tests, the frontend tests and the end-to-end tests, and fails if any fails |

| Environment variable | Default | Meaning |
|---|---|---|
| `ACCOUNTABLE_DB_PATH` | `backend/data/accountable.db` | The database file |
| `ACCOUNTABLE_API_PORT` | `8000` | The backend's port |
| `ACCOUNTABLE_WEB_PORT` | `5173` | The frontend's port |
| `ACCOUNTABLE_TEST_MODE` | not set | `1` turns on the test reset endpoint |

`docs/STATUS.md` says how to install Node.js and uv and how to run the app.

### 2.13 Tests

**Backend (pytest)**, each test on its own temporary database and a fixed today:

- The stage rules: usual probabilities, a hand-set probability kept until the stage changes, Won and Lost fixed at 100% and 0%, the close date set on Won and Lost and kept on reopening, and a stage-change entry for each change and none for a reorder.
- A main contact must be at the deal's organization, and a contact's change of organization clears them on the old organization's deals.
- Deleting: an organization with deals refused, an organization's contacts kept, a contact's activities removed and their deals kept, a deal's activities and stage history removed, and each delete-impact count.
- Card positions: top, bottom, between two cards, and renumbering when positions get too close.
- The board's 30-day window for Won and Lost.
- Timelines: contents and order for contacts and deals.
- Follow-up groups around today.
- Dashboard figures on a small known data set: months, this month, open pipeline by stage, funnel reach (including lost deals and skipped stages), recent activity and follow-ups.
- The data is still there after the app is started again on the same file.
- The sample data matches SMP-3 and its dates are relative to today.
- With the large data set, every endpoint answers in under 100 ms.

**Frontend (Vitest)**:

- Money, percentage and date formats.
- Late deals, follow-up groups and the stage table.
- The board's figures, and the stage, probability and close date after a move.
- Working out the cards above and below from where a card is dropped.
- Table search and sorting, including stage and status order and empty values last.
- The form rules.
- The delete dialogs' wording for each case.

**End to end (Playwright Test, in `e2e/`)**: Playwright starts the backend on port 8100 and the frontend on port 5273, with `ACCOUNTABLE_TEST_MODE=1` and a test database file, so they never meet the user's app or data. Each spec file resets the data before it starts, and the files run one at a time. Every test fails if the browser's console shows an error.

- `dashboard.spec.ts`: lands on the dashboard with sample data; the charts and the pipeline visual are there; the figures match the API; changing the target, winning a deal and logging a follow-up each change the dashboard; marking a follow-up done removes it.
- `organizations.spec.ts`, `contacts.spec.ts`, `deals.spec.ts`: add, search, sort, edit and delete in each table, with every change still there after a reload; the contact status filter; a contact without an organization; a deal can't be saved without an organization and offers only that organization's contacts; each delete dialog's wording and result; late deals labelled.
- `pipeline.spec.ts`: dragging a card to another column changes its stage and probability, and the deals table shows both; a card dropped higher or lower in its own column stays there after a reload; the board's and columns' figures change at once; a deal added in a column starts at that stage; Won sets today's close date; Won and Lost show only the last 30 days.
- `timeline.spec.ts`: logging, editing and deleting an activity on a contact and a deal; newest first; a deal's activities on its main contact's timeline; stage-change entries with no edit or delete.
- `speed.spec.ts`: with the large data set, times opening each screen, searching, sorting and a pipeline move, measured in the page, each under 200 ms.

**By hand, before it's called done**: someone uses every section and every action in a real browser the way a salesperson would, checks each screen by eye against the brand and the chosen mockup, and sees no errors in the browser's console.

---

## 3. Success criteria

| Criterion in the intent | Requirements | Tests |
|---|---|---|
| 1. Starts with one command, lands on the dashboard with sample data | RUN-1, RUN-2, SMP-1 to SMP-4, DSH-1 | `dashboard.spec.ts`, sample data test, by hand |
| 2. Add, search, sort, edit and delete; changes kept; deleting does what it says; reset | TBL-1 to TBL-7, DEL-1 to DEL-7, RUN-3, RUN-4 | Table specs, delete and restart tests |
| 3. Status filter, linked records, organization rules for contacts and deals | TBL-6, LNK-1 to LNK-5 | `contacts.spec.ts`, `deals.spec.ts`, backend link tests |
| 4. Pipeline moves, order kept, live figures, add in a column, late deals, Won and Lost dates and window | STG-1 to STG-10, LATE-1, LATE-2, BRD-1 to BRD-10 | `pipeline.spec.ts`, position and stage tests |
| 5. Timelines, stage-change entries, follow-ups on the dashboard | ACT-1 to ACT-8, DSH-7 | `timeline.spec.ts`, `dashboard.spec.ts`, timeline tests |
| 6. Dashboard figures match the data and follow changes; revenue against target | DSH-2 to DSH-9, TGT-1 | `dashboard.spec.ts`, dashboard figure tests |
| 7. Sharp, modern, on brand; line chart, bar chart, pipeline visual | 2.8, 2.9, 2.10, DSH-3 to DSH-5 | Mockup comparison, by hand |
| 8. Instant with a few thousand records | PERF-1, PERF-2, SMP-5, 2.11 | `speed.spec.ts`, backend speed test |
| 9. Used end to end in a real browser, no console errors | All | Console check in every end-to-end test, by hand |

## Chosen mockup

**Mockup B: Scoreboard**, chosen on December 9, 2026: `docs/mockups/b-scoreboard.html`, with its screenshot `docs/mockups/b-scoreboard.png`. The other two mockups, A: Work first and C: Open canvas, are kept in `docs/mockups/` for reference.

**Why.** The board's look: each column's header is a panel in its stage's tint showing the column's share of the open value, and dragging a card shows clearly where it will land.

**What it changed in this spec.** Section 2.8 now describes B's app shell, dashboard and pipeline. Section 2.9 adds the Midnight surfaces (the rail, the scoreboard and the Won column's header), the colors used on them, and the two chart shades (`coral-chart`, `lost-chart`). The build is checked against B's screenshot at Test.

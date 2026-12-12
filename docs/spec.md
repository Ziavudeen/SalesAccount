# Spec: Accountable

This file describes Accountable as it stands today: the problem it solves, what it does and how it's built. It is the authority on how Accountable behaves. A change edits this file on its own branch, so that once the change is merged, this file describes the product with that change in it. Each change's intent and plan are kept in `docs/changes/<branch name>/`, as the record of why and how it was made.

- Section 1 says what Accountable does, as numbered requirements (such as `STG-4`).
- Section 2 says how it's built and how it looks.

The code and the tests cite requirements by id, design sections by number ("spec 2.8") and the decisions below by number ("Concern 2"). An edit keeps the existing ids and numbers, and adds new ones after them.

The look follows the brand skill (`.claude/skills/brand/`), which takes priority over general design guidance, and the design reference in 2.14. The stack is in `docs/TECH_STACK.md`.

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## What Accountable is

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. Today it is a complete sales CRM for one person, running on their own computer: a private Salesforce that does the everyday CRM essentials really well. It should feel sharp, modern and professional, and be a pleasure to use.

**Who uses it.** One salesperson at a small B2B software (SaaS) company, using Accountable on their own computer every day. The rest of the sales team joins later. No other systems are involved.

**Five sections**, in the order the rail shows them:

| Section | What it's for |
|---|---|
| Dashboard | The landing page: how sales are going at a glance, and the follow-ups that need doing |
| Organizations | The companies we do business with, each with its contacts and deals |
| Contacts | The people we deal with, including leads and customers, each with a timeline |
| Deals | The potential sales, each with its stage, value, close date and timeline |
| Pipeline | The deals as cards on a board, one column per stage, moved by dragging |

**Four kinds of record**, with their fields in 1.1:

- **Organization:** a company we do business with. It has many contacts and many deals.
- **Contact:** a person we deal with, at an organization or at none, with a status of lead, qualified or customer. A lead is a contact with the lead status, so there's no separate list of leads.
- **Deal:** a potential sale with an organization, moving through six stages.
- **Activity:** a note, call or email on a contact or a deal, with an optional follow-up date.

**Not in Accountable yet:**

- Sign-in, user accounts, several people sharing the same data, or a record of who did what
- Reaching Accountable from anywhere but the computer it runs on
- A dark mode or a layout for phones
- AI features
- Email, calendar or phone integrations
- Currencies other than US dollars
- Reports beyond the dashboard
- More than one sales target: one per person, or one that differs month by month
- Tags or custom fields
- Changing the pipeline stages
- Importing or exporting data

Nothing in the design blocks sign-in, sharing or per-person targets later.

## Decisions

These nine questions came up when Accountable was designed, and each is settled as below. The code cites them by number, such as "Concern 2".

1. **Six stages and five brand colors.** The brand gives five colors in a set order for things shown side by side, and the fifth, Raspberry, is its alert color. The four open stages take Sea Green, Marigold, Coral and Cerulean in that order. Won is Midnight and Lost is Sea Mist (grey), so they read as outcomes rather than steps. Raspberry is kept for alerts: late deals and overdue follow-ups.
2. **The sales funnel is a true funnel.** Of the deals that are open or that closed in the dashboard's 12 months, it shows the value that got at least as far as each stage, ending at Won. A deal has reached every stage up to its current one. A lost deal has reached the furthest open stage it was at before it was lost, which comes from its stage history. The open pipeline by stage has its own visual beside it (DSH-4, DSH-5).
3. **A reopened deal keeps its close date.** A deal moved from Won or Lost back to an open stage keeps the close date it was given when it closed. That date is usually in the past, so the deal shows as late straight away, and the message after the move says so: "Reopened at Proposal. It keeps its close date, Dec 1, so it shows as late." Guessing a new date would hide the problem.
4. **A contact who moves to another organization** is removed as main contact on the deals at their old one, since a deal's main contact must be at its organization. The form warns before saving: "Ana Silva is the main contact on 2 deals at Harbor & Pine Logistics. Saving removes them as main contact on those deals." (LNK-4)
5. **Timelines follow the current main contact.** A contact's timeline includes the activities and stage changes of the deals where they're the main contact now. If a deal's main contact changes, its past entries move to the new contact's timeline and leave the old one's. Recording the contact at the time of each activity would add data and rules for little gain.
6. **One target for every month.** Changing the target changes how every past month compares with it: a month of $55,000 beats a $50,000 target and misses a $60,000 one. A history of targets can come with per-person targets.
7. **Starting it for someone non-technical.** The one command needs Node.js 24 or later and uv installed first, and the first start downloads the libraries, so it needs an internet connection once. `docs/STATUS.md` lists the installs with links. `npm run dev` installs everything else on its first run, says clearly what's missing if Node.js or uv isn't installed, and opens the dashboard in the browser when it's ready. The fonts are bundled with the app, so it never needs the internet once installed.
8. **Proving the speed target.** The sample data has about 300 records, and the speed target is for a few thousand. `npm run seed -- --large` loads a larger generated set (SMP-5), which the speed tests use and which can be loaded to check the speed by eye. `npm run seed` on its own loads the normal sample data.
9. **Small text on two brand colors.** White text on Cerulean has a contrast of about 4.0:1 and on Raspberry about 3.6:1, under the 4.5:1 that small text needs for WCAG AA, and Sea Green and Marigold are too light for text on white, as the brand says. Each brand color has a darker "strong" shade of the same hue for small text, links and small badges (2.9). The brand colors themselves are used for fills, chart marks, stage dots and large text.

---

## 1. Requirements

"Today" means the date on the computer Accountable runs on.

### 1.1 The records

Text is trimmed before it's saved, and optional text left blank is saved as empty.

**Organization**

| Field | Rules |
|---|---|
| Name | Required, up to 200 characters, unique ignoring capitals |
| Website | Optional, up to 300 characters. Shown as a link, with `https://` added if it was typed without one |
| Industry | Optional, up to 100 characters. Free text, with the industries already in use offered as suggestions |
| Notes | Optional, up to 5,000 characters |

**Contact**

| Field | Rules |
|---|---|
| Name | Required, up to 200 characters. One field, for the full name |
| Email | Optional, must look like an email address, up to 320 characters |
| Phone | Optional, free text up to 50 characters |
| Job title | Optional, up to 200 characters |
| Organization | Optional |
| Status | Required: Lead, Qualified or Customer. A new contact starts as Lead unless another is chosen. Status changes only by hand: winning a deal doesn't change it |

**Deal**

| Field | Rules |
|---|---|
| Name | Required, up to 200 characters |
| Organization | Required |
| Main contact | Optional, and must be a contact at the deal's organization |
| Stage | Required: New, Qualified, Proposal, Negotiation, Won or Lost. A new deal starts at New unless another is chosen |
| Value | Required, whole US dollars from $0 to $100,000,000 |
| Probability of close | Whole percent from 0 to 100, set by the stage rules in 1.2 |
| Close date | Required. The expected close date while the deal is open, and the actual one once it's won or lost. A new deal's starts 30 days from today, or today when it's added at Won or Lost |

**Activity**

| Field | Rules |
|---|---|
| Type | Required: Note, Call or Email |
| Relates to | Exactly one contact or one deal, set when it's logged. Editing can't move it to another record |
| Description | Required, up to 5,000 characters |
| When | Required date and time. Defaults to now when logging |
| Follow-up date | Optional day, with no time |
| Done | Yes or no, for an activity with a follow-up date. Starts as no. Clearing the follow-up date clears it |

**Stage-change entry**: the deal, the stage it moved from, the stage it moved to, and when. Accountable records these itself. Nobody can add, edit or delete one.

**Monthly sales target**: one amount in whole US dollars, from $1 to $1,000,000,000.

Every record also keeps when it was created and when it last changed.

### 1.2 Stages and probability

- **STG-1** The stages, in order: New, Qualified, Proposal, Negotiation (the open stages), then Won and Lost (the closed stages).
- **STG-2** Each stage's usual probability of close: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%.
- **STG-3** A new deal takes its stage's usual probability unless another is entered for an open stage.
- **STG-4** When a deal's stage changes, whether its card is dragged or the deal is edited, its probability becomes the new stage's usual one. In the edit form, choosing a new stage fills in its usual probability, which can be changed before saving.
- **STG-5** A probability set by hand on an open deal is kept until the stage changes.
- **STG-6** A Won deal's probability is always 100% and a Lost deal's always 0%. Only an open deal's probability can be set by hand.
- **STG-7** When a deal moves to Won or Lost, its close date becomes today. In the edit form, choosing Won or Lost fills in today, which can be changed before saving. A won or lost deal's close date can also be corrected by hand afterwards, for a deal that closed a few days before it was marked.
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
- **ACT-2** An activity's type, description, time, follow-up date and done flag can be edited, and an activity can be deleted. Its contact or deal can't be changed.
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

- **TBL-1** Organizations, Contacts and Deals each have a table with a search box, column headings that sort when clicked (once for ascending, again for descending, and a third time ascending again), an Add button, and Edit and Delete on every row. A record's name opens its page.
- **TBL-2** Search matches any part of the fields below, ignoring capitals, and updates as you type.
- **TBL-3** The columns:

| Table | Columns | Search covers | Starts sorted by |
|---|---|---|---|
| Organizations | Name, Industry, Website, Contacts, Open deals, Open pipeline | Name, industry, website | Name, A to Z |
| Contacts | Name, Status, Organization, Job title, Email, Phone | Name, organization, job title, email, phone | Name, A to Z |
| Deals | Name, Organization, Main contact, Stage, Value, Probability, Expected revenue, Close date | Name, organization, main contact, stage | Close date, soonest first |

- **TBL-4** Stage sorts in pipeline order and status in the order Lead, Qualified, Customer. Empty values sort last either way.
- **TBL-5** A table shows 50 rows a page, with the number of matching records. Controls for the next and previous page show when there's more than one page. A new search or a new sort goes back to the first page, and an address past the last page shows the last page. The search, sort, page and status filter are kept in the page's address, so a refresh keeps them.
- **TBL-6** Contacts can be filtered by status: All, Leads, Qualified or Customers, each with its count of all contacts, whatever the search. The filter and the search work together.
- **TBL-7** Adding and editing happen in a form in a dialog. Adding a contact or deal from an organization's page fills in the organization. Adding a deal from a contact's page fills in the contact and their organization; for a contact with no organization it fills in nothing, as a deal's organization comes first.

### 1.8 Pipeline board

- **BRD-1** The board has one column per stage, in stage order. Each open stage's column shows all the open deals at that stage. The Won and Lost columns show only the deals whose close date is no more than 30 days before today.
- **BRD-2** A card shows the deal's name, organization, value, probability, close date and main contact. A late card shows the "Late" label.
- **BRD-3** Dragging a card to another column changes the deal's stage, with the rules in 1.2, and the card stays where it was dropped in that column.
- **BRD-4** Dragging a card up or down its own column changes its place.
- **BRD-5** The order of the cards in each column is saved, so it's the same after a refresh or a restart.
- **BRD-6** The board shows the number, total value and expected revenue of all open deals. Each column shows the number, total value and expected revenue of its own cards.
- **BRD-7** When a card is dropped, the card and every figure change straight away, before the server replies. If the save fails, the card goes back and a message says the move wasn't saved. If the board was out of date, the message says so and the board reloads.
- **BRD-8** Each column has a button to add a deal at that stage, Won and Lost included. The new deal goes to the top of the column. "Add deal" in the board's header adds a deal at New. A deal whose stage is changed in its edit form also goes to the top of its new column.
- **BRD-9** Clicking a card, or pressing Enter on it, opens the deal's page.
- **BRD-10** Cards can be moved with the keyboard too: Space to pick up, the arrow keys to move, Space to drop, Escape to cancel. The moves are announced for screen readers.

### 1.9 Dashboard

- **DSH-1** The dashboard is the landing page, at `/`.
- **DSH-2** This month: revenue won, deals won, the target, progress toward the target as a percentage (which can pass 100%), how much is still to go or, once it's passed, by how much the target is beaten, and how many days are left in the month. A month exactly on the target counts as met.
- **DSH-3** The last 12 months (this month and the 11 before it): revenue won each month as a line chart, with the target as a line across it; and deals won and lost each month as a bar chart. A won or lost deal counts in the month of its close date.
- **DSH-4** The open pipeline: the number of open deals, their total value and their expected revenue, and the same three figures for each open stage, shown as a visual of the pipeline.
- **DSH-5** The sales funnel (Concern 2): for the deals that are open or that closed in the 12 months of DSH-3, the number and value of deals that reached each stage from New to Won. Lost deals are shown beside it, with their number and value.
- **DSH-6** Recent activity: the 10 most recent activities and stage-change entries across all records, leaving out activities dated in the future. Each one links to its contact or deal.
- **DSH-7** Follow-ups: every follow-up not marked done, in three groups: overdue (oldest first), due today, and upcoming (soonest first). Each group gives the count of all its follow-ups and lists the first 10, with a way to show the rest. Each one shows its type, description, contact or deal, and due date, links to its record, and can be marked done there.
- **DSH-8** The monthly target can be changed from the dashboard, and the figures that use it change straight away.
- **DSH-9** The figures come from the database each time the dashboard is shown, so they reflect every change made elsewhere, such as a deal marked won or a new follow-up.

### 1.10 Monthly target

- **TGT-1** There is one monthly sales target in US dollars, the same for every month (Concern 6). It's changed from the dashboard (DSH-8). The sample data sets it to $60,000, and resetting the data sets it back.

### 1.11 Sample data

- **SMP-1** The sample data is loaded when the database is new, on the first start, and by `npm run seed`, which replaces all the data. A database counts as new until the sample data has been loaded into it once, so deleting every record never brings the sample data back on the next start.
- **SMP-2** It belongs to a small B2B software company that sells subscriptions and implementation work to other companies. The companies and people are made up. Their emails and websites use the reserved `.example` domain, so no real company is named or linked to.
- **SMP-3** Its size and shape:
  - **20 organizations** across at least 8 industries, such as logistics, healthcare, retail, financial services, manufacturing, education, hospitality and professional services, each with a website and some with notes. Two have no deals yet, so deleting an organization can be tried on the sample data.
  - **60 contacts**: about 24 leads, 16 qualified and 20 customers, with job titles that fit a B2B sale. About 6 have no organization. The customers are at organizations that have won deals.
  - **45 deals** from about $5,000 to $150,000, named for what's being sold (such as "Growth plan, 40 seats", "Implementation package" or "Annual renewal"):
    - 16 won over the past 12 months, at least one in most months, 3 of them in the last 30 days, and this month's won revenue between 40% and 80% of the target;
    - 8 lost over the past 12 months, 2 of them in the last 30 days, lost at different stages;
    - 21 open: 5 New, 6 Qualified, 5 Proposal and 5 Negotiation. 4 of them are late, and the rest are expected to close over the next 4 months.
  - **A monthly target of $60,000** that at least 4 of the past 12 months beat and at least 4 miss.
  - **A stage history** for every deal that has moved, consistent with its stage now and with how far each lost deal got.
  - **150 activities** on contacts and deals over the past 12 months: notes, calls and emails written the way a salesperson would write them. Among them, 3 follow-ups are due today, 6 are due in the next two weeks, 4 are overdue and about 15 are done.
- **SMP-4** Every date is relative to the day the data is loaded, so it looks current whenever it's loaded or reset. Nothing that has already happened (an activity, a stage change, a deal won or lost) is dated in the future; a deal closed today is stamped just after midnight. The data is generated the same way every time, with a fixed random seed, so the tests can rely on it.
- **SMP-5** `npm run seed -- --large` loads a larger generated set of the same shape for the speed tests: 300 organizations, 1,500 contacts, 2,000 deals and 6,000 activities (Concern 8).

### 1.12 Running, keeping data and resetting

- **RUN-1** `npm run dev` starts the backend and the frontend together and opens the dashboard in the browser. It works the same on Mac, Linux and Windows (Concern 7).
- **RUN-2** Once installed, Accountable needs no internet connection. It makes no calls to outside services, and its fonts are bundled.
- **RUN-3** Every change is saved to the database file as soon as it's made, so it's there after a browser refresh and after a restart.
- **RUN-4** `npm run seed` resets the data to the sample data. It works whether or not the app is running; an open browser shows the new data when it's refreshed.
- **RUN-5** `npm test` runs every test, needs nothing else running, and never changes the user's data.

### 1.13 Speed

- **PERF-1** With the large data set loaded, on a typical laptop: each screen shows its data within about 200 ms of opening it; search results update within 200 ms of typing; a sort takes under 200 ms; and a pipeline move updates the card and the figures within 200 ms. On the dashboard, this is its figures and lists: its two charts are drawn in the frame after them, as Recharts needs about 90 ms more for them on the development server.
- **PERF-2** With the large data set, every API request is answered in under 100 ms, which leaves the browser the rest of the 200 ms.

### 1.14 Quality

- **QA-1** Every screen is sharp, modern and professional, and follows the brand (2.9). The dashboard is the showpiece, with a line chart, a bar chart and a visual of the pipeline.
- **QA-2** No screen or action shows an error in the browser's console.
- **QA-3** Before a change is called done, someone uses what it touches end to end in a real browser, the way a salesperson would, and checks each screen by eye. Passing tests is necessary, but it isn't enough.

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

Every host, proxy target and test address is `127.0.0.1`, never `localhost`, which on Windows can mean IPv6, where Uvicorn isn't listening. Uvicorn starts the app through its factory (`--factory backend.main:create_app`), so importing the backend never opens the user's database. Accountable always runs on Vite's development server; there is no production build to serve.

### 2.2 Files

```
package.json              npm workspaces ["frontend"], and the commands (2.12)
pyproject.toml, uv.lock   the backend's Python project
scripts/dev.mjs           npm run dev: checks Node.js and uv, installs if needed, starts both, opens the browser
backend/
  main.py                 create_app(): the routers under /api, startup (create the tables, load the sample
                          data if new), service errors turned into 404 and 409 replies, the test router
                          only in test mode
  config.py               settings from environment variables
  db.py                   the engine, the six tables (SQLAlchemy Core), SQLite's settings
  clock.py                today() and now(), replaceable in tests
  errors.py               NotFound and RuleBroken(code, detail), raised by the services
  rules.py                stages, probabilities, late deals, follow-up groups, card positions, the funnel:
                          pure functions
  schemas.py              Pydantic request and reply models, with the field rules of 1.1
  services/               one module per area: organizations, contacts, deals, activities,
                          timeline, pipeline, dashboard, settings
  routers/                one module per area, thin: check the request, call the service, reply.
                          testing.py is the test-only reset
  seed.py                 the sample data and the large set: python -m backend.seed [--large]
  seed_data.py            the hand-written names, industries, job titles, deal names and descriptions
  tests/                  pytest
  data/                   the user's database file, ignored by git
frontend/
  package.json, vite.config.ts, tsconfig.json, index.html, components.json, public/favicon.svg
  src/
    main.tsx, App.tsx, routes.tsx   providers and routes
    api/                  the fetch client, the reply types, query keys, a query module per area,
                          prefetching (prefetch.ts) and what a change refreshes (refresh.ts)
    components/           AppShell, Sidebar, PageHeader, Panel, StatTile, DataTable, RowActions,
                          ConfirmDialog, RecordCombobox, FormField, the badges, Money, CloseDate,
                          ActivityChip, Timeline, ActivityComposer, EmptyState, ErrorState, NotFound,
                          Placeholders, useDocumentTitle, useRecordId
    components/ui/        shadcn/ui components restyled to the brand, the icon sprite (icon.tsx) and
                          the plain-text tooltips (tooltip.tsx)
    features/             dashboard/, organizations/, contacts/, deals/, activities/, pipeline/: each
                          area's screens, forms, dialogs and form schemas
    lib/                  format.ts, dates.ts, stages.ts, sorting.ts, diff.ts, deleteCopy.ts, board.ts,
                          utils.ts: pure helpers
    styles/theme.css      the brand's tokens and fonts for Tailwind
    test/                 Vitest's setup and shared test data
    (unit tests sit beside the code as *.test.ts and *.test.tsx)
e2e/
  playwright.config.ts, env.ts, global-setup.ts, fixtures.ts, helpers.ts, *.spec.ts
```

### 2.3 Libraries

Popular, well-supported libraries, as `docs/TECH_STACK.md` asks.

| Need | Library |
|---|---|
| Routes | React Router |
| Server data, caching, updating the board before the server replies | TanStack Query |
| Tables: search, sort, paging | TanStack Table |
| Drawing only the cards in view in a long board column | TanStack Virtual |
| Charts: the revenue line and the won and lost bars | Recharts |
| Drag and drop on the board | dnd-kit (`@dnd-kit/core`, `@dnd-kit/sortable`) |
| Forms and validation | React Hook Form with Zod |
| Styling | Tailwind CSS |
| Dialogs, alert dialogs, popovers, selects, toggle groups, rich tooltips | Radix UI, through shadcn/ui components restyled to the brand |
| Searchable select for organizations and contacts | cmdk (the shadcn/ui combobox) |
| Messages after an action | Sonner |
| Icons | Lucide |
| Dates | date-fns |
| Fonts, bundled for offline use | Fontsource: Instrument Sans, Instrument Serif, JetBrains Mono |
| Starting both servers, opening the browser | concurrently, open |
| Frontend tests | Vitest, Testing Library, jsdom |
| End-to-end tests | Playwright Test, with the installed Google Chrome |
| Backend | FastAPI, Uvicorn, SQLAlchemy 2 (Core only), Pydantic 2 |
| Backend tests | pytest, with FastAPI's TestClient on `httpx2`, which Starlette's TestClient asks for |

The pipeline bar and the funnel on the dashboard are plain HTML, not charts. The checkbox is a native `<input type="checkbox">` in the brand's style rather than Radix's.

### 2.4 Database

The SQLite file is `backend/data/accountable.db`; `ACCOUNTABLE_DB_PATH` points elsewhere. Each connection turns on foreign keys (`PRAGMA foreign_keys = ON`), uses WAL mode and waits up to 10 seconds for a lock (`busy_timeout`). The tables are created with `metadata.create_all` at startup. The SQL is kept portable, with no SQLite-only functions in queries, so moving to Supabase's Postgres later is a change of connection plus migrations. Until then there are no migrations: after a change to the tables, `npm run seed` rebuilds them.

| Table | Columns |
|---|---|
| `organizations` | `id`, `name` (unique index on `lower(name)`), `website`, `industry`, `notes`, `created_at`, `updated_at` |
| `contacts` | `id`, `name`, `email`, `phone`, `job_title`, `organization_id` → organizations, ON DELETE SET NULL, `status` (`lead`, `qualified`, `customer`), `created_at`, `updated_at` |
| `deals` | `id`, `name`, `organization_id` → organizations, NOT NULL, ON DELETE RESTRICT, `contact_id` → contacts, ON DELETE SET NULL, `stage` (`new`, `qualified`, `proposal`, `negotiation`, `won`, `lost`), `value` (integer dollars, 0 to 100,000,000), `probability` (integer, 0 to 100), `close_date`, `position` (real number: the card's place in its column), `created_at`, `updated_at` |
| `activities` | `id`, `type` (`note`, `call`, `email`), `contact_id` → contacts, ON DELETE CASCADE, `deal_id` → deals, ON DELETE CASCADE, `description`, `occurred_at`, `follow_up_date`, `follow_up_done`, `created_at`, `updated_at`. A CHECK makes exactly one of `contact_id` and `deal_id` set |
| `stage_changes` | `id`, `deal_id` → deals, ON DELETE CASCADE, `from_stage`, `to_stage`, `changed_at` |
| `settings` | One row: `id` (always 1), `monthly_target` (integer dollars, at least 1). The database is new until this row exists (SMP-1) |

Indexes: every foreign key, `deals (stage, position)`, `deals (close_date)`, `activities (occurred_at)`, `activities (follow_up_done, follow_up_date)`, `stage_changes (changed_at)`.

The database enforces what it can: the foreign keys and what happens on delete, the allowed values, the ranges, and the one-of-contact-or-deal check. The services enforce the rest inside one transaction per request: the main contact being at the deal's organization, probability and close dates on a stage change, and the stage-change entries.

Times are stored in UTC. Close dates and follow-up dates are plain days.

### 2.5 API

JSON under `/api`. Days are `YYYY-MM-DD`; times are ISO 8601 in UTC, ending in `Z`; money is whole dollars as integers; probability is a whole number. Stages, statuses and activity types use the lowercase ids from the database; the frontend shows the names. FastAPI's own docs pages and OpenAPI schema are turned off.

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
| `PATCH /api/contacts/{id}` | Change one. A change of organization also clears them as main contact on deals at the old one (LNK-4), and the reply's `removed_as_main_contact` says how many |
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
| `GET /api/pipeline` | The board: `{ "columns": [ { "stage": "new", "deals": [ ... ] } ] }`, all six stages in order, each column's deals in position order |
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

A timeline entry is either an activity or a stage change. Each carries the organization of its contact or deal, which the dashboard shows beside each follow-up and recent entry. A stage-change entry carries no contact.

```json
{ "kind": "activity", "id": 88, "type": "call", "description": "Walked through pricing for 40 seats. Wants a revised quote.",
  "occurred_at": "2026-12-07T15:30:00Z", "follow_up_date": "2026-12-10", "follow_up_done": false,
  "contact": null, "deal": { "id": 17, "name": "Growth plan, 40 seats" },
  "organization": { "id": 3, "name": "Harbor & Pine Logistics" } }

{ "kind": "stage_change", "id": 301, "from_stage": "proposal", "to_stage": "negotiation",
  "occurred_at": "2026-12-05T10:12:00Z", "deal": { "id": 17, "name": "Growth plan, 40 seats" },
  "organization": { "id": 3, "name": "Harbor & Pine Logistics" } }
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

`months` has 12 entries, oldest first, and the last one is this month. `follow_ups` holds every open follow-up; the dashboard decides how many to show (DSH-7). The frontend works out progress, the amount to go and the days left from `today`, `monthly_target` and this month's entry.

**Requests.** A body with a field the API doesn't know is refused. `PATCH` takes only the fields that changed, and can't clear a required field with `null`.

**Changing a deal.** When the stage changes: the probability is the one sent, or the new stage's usual one if none was sent, and always 100 for Won and 0 for Lost; the close date is the one sent, or today if none was sent and the new stage is Won or Lost; the deal goes to the top of its new column; and a stage-change entry is recorded. The edit form sends the probability and close date it filled in, so what the user sees is what's saved.

**Moving a card.** `POST /api/deals/{id}/move` takes `{ "stage": "won", "above_id": 12, "below_id": 40 }`, naming the cards now above and below it (`null` at the top or bottom of the column). Its new position is halfway between theirs, one less than the card below when it's at the top, and one more than the card above when it's at the bottom. If two positions get closer than 0.000001, the column is renumbered 1, 2, 3 and so on. A neighbour that isn't in that stage, or neighbours in the wrong order (the card above sitting below the card below), mean the board is out of date: the reply is a 409, and the board reloads. If the stage changed, the stage rules apply as for `PATCH`, except that the card keeps the place it was dropped in.

**Errors.** 404 for a record that doesn't exist, whether it's in the address or named in the request, such as a deal's organization: `{ "detail": "Deal not found." }`. 409 for a broken rule, with a `detail` that can be shown as it is and a `code`:

| Code | When | Message |
|---|---|---|
| `organization_name_taken` | Another organization has the name, ignoring capitals | "There's already an organization called Harbor & Pine Logistics." |
| `organization_has_deals` | Deleting an organization that has deals | "Harbor & Pine Logistics has 3 deals. Move them to another organization or delete them first." ("Move it … delete it first" for one deal) |
| `contact_not_at_organization` | A deal's main contact isn't at its organization | "Ana Silva isn't at Harbor & Pine Logistics. Choose a main contact from Harbor & Pine Logistics, or none." |
| `board_out_of_date` | A move's neighbours don't match the board | "The board changed before the move could be saved. It has been reloaded, so try again." |

422 for invalid input, in FastAPI's usual shape. The forms check the same rules first, so the user normally sees a message by the field before anything is sent.

**Tests only.** `POST /api/test/reset` with `{ "size": "sample" }` or `{ "size": "large" }` reloads the data. The route exists only when `ACCOUNTABLE_TEST_MODE=1`, which only the test setup sets.

### 2.6 Backend rules in detail

- **Dates.** `clock.today()` is the computer's local date and `clock.now()` the time in UTC. Services get today from the clock, and the tests replace it with a fixed date. An activity logged without a time gets the API's `now()`.
- **Monthly figures and the funnel** are worked out in Python from one query each, which keeps the SQL portable and is quick at a few thousand deals.
- **The funnel.** A deal counts if it's open or its close date falls in the dashboard's 12 months. An open or won deal has reached every stage up to its own; won deals reach all five funnel steps. A lost deal has reached the furthest open stage in its stage history; one with no history has reached New.
- **Timelines** come from two queries, one for activities and one for stage changes, merged and sorted in Python. A timeline is returned whole.
- **Follow-up groups** use `rules.follow_up_group(follow_up_date, today)`, which returns `overdue`, `today` or `upcoming`.
- **The board** returns the open deals and the deals closed on or after 30 days before today, sorted by position within each stage.
- **Replies** for lists, timelines, the board and the dashboard are serialized straight to JSON with `pydantic_core`, which keeps them well under PERF-2; a test checks each against its reply model.
- **Sample data** lives in `backend/seed.py`, with its hand-written lists in `seed_data.py`. The sample set is built by design to meet SMP-3, with dates and values drawn from a fixed random seed, and it's checked against SMP-3 (or the large set's counts) before anything is written. Loading then drops and recreates every table and fills them in one transaction, without deleting the file, so a running app sees the new data.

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

The browser tab's title names the screen, such as "Deals · Accountable" or "Harbor & Pine Logistics · Accountable". A table keeps its search, sort and page in the address as `q`, `sort`, `dir` and `page` (and the contacts table its filter as `status`), replacing the history entry rather than adding one, so Back leaves the screen. The router doesn't wrap navigation in React transitions (`useTransitions={false}`), so these are in the address straight away.

**Data.** TanStack Query loads and caches each list, record, timeline, the board and the dashboard. Each area's query is a `queryOptions` object, shared by its hook and by `api/prefetch.ts`, which asks for a section's data as soon as its address changes, before its screen draws. Fetched data counts as fresh for 30 seconds; the dashboard and the board are fetched again every time they're shown (DSH-9). Every change marks all the record lists, records, timelines, the board and the dashboard as out of date, since a change can show up in any of them; a deleted record's own queries are marked out of date without being fetched again. A refused or missing record isn't asked for again; other failed loads are retried once. TanStack Query tells the screens about new data in a microtask rather than a timer, so a frame can't be drawn in between. The tables load the whole list once and search, sort and page it in the browser with TanStack Table.

**Days.** Every close date and follow-up date is read as a local day by one helper in `lib/dates.ts` (date-fns `parseISO`), never with `new Date(string)`, which reads a bare date as midnight UTC: the day before in the Americas.

**Moving a card.** On drop, the frontend works out the cards above and below from the board's final arrangement (`lib/board.ts`), cancels any board request in flight, and updates the cached board at once: the card's stage, place, probability and (for Won and Lost) close date. `lib/board.ts` works out the board's and the columns' figures from the cards, so they change in the same moment. The request is sent next. If it fails, the board goes back to how it was and a message says the move wasn't saved. Either way, the board, the deals list and the dashboard are refreshed once the move has settled.

**Forms** use React Hook Form with Zod schemas that repeat the backend's rules. An edit sends only the fields that changed (`lib/diff.ts`). Field errors from the API, such as a taken name or a contact at another organization, show on their field. The stage list and usual probabilities are defined once in `lib/stages.ts` and once in `backend/rules.py`, and both have a test that checks them against the table in STG-2. The API is the final check.

**No StrictMode.** `main.tsx` doesn't use React's StrictMode: on Vite's development server, where Accountable always runs, it renders everything twice, and the board with the large set needs that time.

### 2.8 Screens

The screens follow the design reference, mockup B: Scoreboard (2.14).

**App shell.** A Midnight rail down the left, 96 px wide, with the Accountable mark at the top and the five sections below it in order: Dashboard, Organizations, Contacts, Deals, Pipeline. Each section is an icon with a short label under it, in `on-dark-muted`. The current section has a Sea Green icon, a white label and a faint Sea Green background. The main area sits on the page background with 36 px of space around it. Each screen starts with its title and, on the right, its main action, such as "Add deal". There is no bar or line across the top of the page.

**Dashboard.** From the top:

1. The title "Dashboard" and, under it, a short accent line in Instrument Serif with today's date, such as "Wednesday, December 9".
2. **The scoreboard**: one Midnight panel across the full width, the dashboard's one bold element.
   - On the left, "Revenue won in December": a ring showing progress toward the target, with the percentage in its middle (the ring fills once the target is met, and the percentage goes past 100%); the revenue won so far with "USD"; "of the $60,000 monthly target"; two small figures, "Still to go" and "Days left" ("Target beaten by" and the amount once it's passed); and an "Edit target" button.
   - **Edit target** opens a dialog with one field, "Monthly target (USD)", from $1 to $1,000,000,000. Saving says "Monthly target set to $80,000."; saving it unchanged closes without a message.
   - On the right, **Revenue won by month**: a line chart of the 12 months, with the target as a labelled dashed line. A month's point is filled when it met the target and hollow when it didn't. The best month's figure is labelled. The current month's point is joined by a dotted line and labelled with its figure and "so far", on the side of its point away from the target line unless that side has no room. The axis always reaches the target, so the target line shows. A month's tooltip says "Beat the target by", "Missed the target by", or for this month "Still to go".
3. Three figure panels: **Deals won this month** (the count, and what they're worth), **Open pipeline** (the total value of open deals in USD, and how many there are) and **Expected revenue** (in USD, and its share of the open value).
4. **Open pipeline by stage**, across the full width: one bar split into the four open stages in proportion to their value, with a thinner bar under it showing the expected revenue on the same scale. Under the bars, each stage's name, number of deals, value and expected revenue. Each part's tooltip gives its stage's deals and value or expected revenue.
5. **Deals won and lost by month**, a bar chart whose tooltip gives both counts, beside the **Sales funnel**: a bar for each step from New to Won, centred so they narrow like a funnel, with the number of deals, the value and the share of New's value that reached it, and a tooltip with what reached the step. Lost is shown under it, with its number and value.
6. **Follow-ups**, across seven-twelfths of the width, in the three groups of DSH-7, each with its count. Each group lists its first 10, with "Show all 112" under a longer group and "Show fewer" to go back. An empty group says "Nothing overdue.", "Nothing due today." or "Nothing coming up.". Each row has a checkbox to mark it done ("Follow-up marked done.", with Undo; it leaves the list at once and comes back if the save fails), the type icon, the description cut to one line, the contact or deal with its organization, and the due date: "3 days overdue", "Due today" or "Thu, Dec 10". Beside it, **Recent activity**: the last 10 entries, each with its icon, its text, its record and how long ago it happened. An activity names its deal if it has one, otherwise its contact, then the organization. A stage change reads "Growth plan, 40 seats moved from Proposal to Negotiation", with the deal linked.

Every chart has a tooltip with its exact figures, and its axes and labels say what's measured, so reading it doesn't rely on color.

**Organizations table, Contacts table, Deals table.** The search box is at the top left of the table's panel, with a small "Clear" button inside it and the result count beside it ("312 deals"). The Contacts table has the status filter as a row of chips beside the search. Each row ends with Edit and Delete icon buttons, with tooltips. Numbers, money and dates are right-aligned in JetBrains Mono. A search with no results says "No deals match 'harbor'" with a "Clear search" button.

**Record pages.** At the top, Edit is the white button and Delete the Raspberry one, as the page background is grey. The deal lists on record pages show open deals first, soonest close date first, then closed deals, most recent first.

- **An organization's page.** The name, industry, website link, Edit and Delete at the top. A panel with the notes. The open pipeline value and expected revenue across its deals. A Contacts panel (name, job title, status, email) with "Add contact", and a Deals panel (name, stage, value, close date, Late) with "Add deal".
- **A contact's page.** The name, status, job title and organization at the top, with Edit and Delete. A details panel with email (a mailto link), phone and organization. A panel of the deals where they're the main contact, with "Add deal". The timeline takes the wider column.
- **A deal's page.** The name, stage, Late label if late, Edit and Delete at the top. Its value, probability, expected revenue and close date as four figures. Its organization and main contact as links. A row showing the six stages with the current one marked, for display only. The timeline takes the wider column.

**Timeline.** At the top, a form to log an activity: Note, Call or Email as a three-way switch (starting at Note), the description, "When" and an optional follow-up date. "When" shows the current time and keeps up with the clock; left unchanged, the activity is saved at the moment it's logged. After logging, the form clears but keeps the type, ready for the next one. Below, the entries, newest first, under day headings ("Today", "Yesterday", "Thursday, December 3"). An activity shows its type icon, description, time, and, if it has a follow-up, a Done checkbox and its date: "Follow-up 3 days overdue" (Raspberry), "Follow-up due today" (Marigold) or "Follow-up on Thu, Dec 10", and "Follow-up on Dec 10" once done. Ticking Done shows at once, and goes back with a message if the save fails. An activity's Edit and Delete buttons, named "Edit this call" and "Delete this call", appear on hover and on keyboard focus, and always show on a touch screen. A stage-change entry shows "Moved from Proposal to Negotiation" in a quieter style, with no controls. On a contact's timeline, entries from a deal show the deal's name as a link.

**Pipeline.** The header has three small figure panels, "Open deals", "Open value (USD)" and "Expected revenue (USD)", and an "Add deal" button lined up with the bottom of the figures, 24 px from them. Six columns fill the width, each at least 200 px; on a narrow screen the board scrolls sideways. The board fills the window's height, ending 24 px above its bottom, and each column scrolls on its own, with a 6 px scrollbar in the gap beside it.

- **Column headers** are rounded panels in the stage's tint: Midnight with white text for Won and Sea Mist for Lost. Each has the stage's name, its count, a "+" button, its total value, and its expected revenue. Open stages also have a thin bar showing the column's share of the open value. The Won and Lost headers say "Closed in the last 30 days".
- **Cards** are white, under the header on the page background. Each shows the organization (small and muted), the deal's name (two lines at most), its value, its probability in a small chip in the stage's tint, the main contact's initials (with the full name on hover and for screen readers), and the close date with a calendar icon. A late card adds the "Late" label and shows its date in the alert color. A card opens with a click or Enter; only Space picks it up.
- **While a card is dragged**, it lifts with a slight tilt and a deeper shadow. Its place in its own column shows as a dashed gap labelled "Drop here"; once it leaves the column, a faded copy stays where it was, and the gap shows where it will land. The dashed edge marks the drop point only; panels and cards stay without outlines.
- **After a move**, a message shows only for a move to Won or Lost ("Moved to Won. Close date set to today, Dec 9.") and for a reopened deal ("Reopened at Proposal. It keeps its close date, Dec 1, so it shows as late.", Concern 3). Other moves show only on the board. A failed move says "The move wasn't saved. Check that Accountable is still running, then try again." A move refused because the board was out of date shows the API's own words.

**Forms.** In dialogs, with every field labelled, required ones marked, and the message under the field. Saving a form with nothing changed closes it without a message.

- Organization: Name, Website, Industry (with suggestions), Notes.
- Contact: Name, Email, Phone, Job title, Organization (searchable by any part of the name, with "No organization"), Status. Changing the organization of a main contact shows the warning of Concern 4 before saving.
- Deal: Name, Organization (searchable by any part of the name), Main contact (only that organization's contacts, with "No main contact", and disabled until an organization is chosen), Stage, Value (USD), Probability (%) (filled in from the stage; for Won and Lost it shows 100% or 0%, can't be typed, and says why), and the close date, labelled "Expected close date" while open and "Close date" once won or lost.
- Activity (when editing): Type, Description, When, Follow-up date, Done. Done can only be ticked with a follow-up date, and clearing the date clears it.

**Delete dialogs.**

- An organization with deals: "Harbor & Pine Logistics can't be deleted yet". "It has 3 deals. Move them to another organization or delete them first." Buttons: "View its deals" and "Close".
- An organization without deals: "Delete Harbor & Pine Logistics?" "Its 4 contacts will be kept, with no organization. This can't be undone." Buttons: "Cancel" and "Delete organization".
- A contact: "Delete Ana Silva?" "This also deletes the 6 activities logged on this contact. The 2 deals where they're the main contact are kept, with no main contact. This can't be undone."
- A deal: "Delete Growth plan, 40 seats?" "This also deletes its 5 activities and its stage history. This can't be undone." With no activities: "This also deletes its stage history."
- An activity: "Delete this call?" "This can't be undone." The button names the type: "Delete call".

Counts of zero leave their sentence out. A count of one reads "Its 1 contact will be kept", "the 1 activity" and "The 1 deal where they're the main contact is kept".

**Loading and errors.** Screens show grey placeholder shapes while loading, which locally is rarely seen. A failed save shows the API's own words for a broken rule (a 409), and otherwise "Couldn't save the deal. Check that Accountable is still running, then try again." A record that doesn't exist shows a page titled "Deal not found" (or contact, or organization), with "This deal doesn't exist. It may have been deleted." and a link back to the table.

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

Each brand color also has a light tint, about 15% of the color on white, for badge, chip and column-header backgrounds, with the strong shade as the text on it. Every pairing of text and background meets 4.5:1. Tailwind's theme (`styles/theme.css`) holds only these tokens: its default colors, fonts and shadows are switched off, so nothing off-brand can be used by accident.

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
| Body text, table cells, times in the timeline | Instrument Sans | 14 px, regular |
| Links to related records | Instrument Sans | Medium |
| Labels, column headings, form labels | Instrument Sans | 12 px, semibold, muted |
| Scoreboard figure | JetBrains Mono | 36 px, semibold, tabular figures |
| Dashboard figures | JetBrains Mono | 30 px on a 42 px line, semibold, tabular figures |
| Money, counts, percentages, dates in tables, panels and on cards | JetBrains Mono | 13 px, medium |
| Chart axis labels, the target's amount beside its line | JetBrains Mono | 11 px |

Instrument Serif is used only for the dashboard's accent line. The 14 px body size is set on `body` only, so the root stays at 16 px and every Tailwind size in rem is the pixel size it names: `px-6` is 24 px, as in the mockup.

**Shape and depth.** The scoreboard has 24 px corners, panels 16 px, column headers 14 px, cards 12 px, buttons and inputs 10 px, badges fully round. Buttons and inputs are 40 px high. Panels and cards have no outline; they stand off the page with a soft shadow (`0 1px 2px rgba(7, 59, 76, 0.04), 0 4px 16px rgba(7, 59, 76, 0.06)`). Inputs are filled with the page color instead of outlined. A dragged card and the messages after an action have a deeper shadow; the messages appear bottom right, as white panels.

**What the brand rules out.** No outlines on panels or cards. No border on one edge of a panel or card, so a card's stage or lateness is never shown as a colored stripe down its side: it's shown with a dot or a label. No line across the top of the page or under the screen title. One gradient only: a faint Sea Green fill under the revenue line.

**Charts.** Bars and areas use the stage colors as fills, with `coral-chart` for Proposal and `lost-chart` for Lost. Every stage in a chart is labelled by name, so no stage relies on its color alone. Segments of the same bar have a 3 px gap between them. Bars are rounded only at their data end.

- **On the scoreboard**, the revenue line is Sea Green at 2.5 px on Midnight (6.4:1), the target is a dashed Sea Mist line labelled "Target $60k", and the axes are `on-dark-muted` with `dark-grid` grid lines.
- **On white panels**, lines use the strong shades at 2.5 px so they stand out, and grid lines are `line`.
- **Everywhere**, grid lines are horizontal only, and tooltips are white panels with the shadow.

**Motion.** Hovers and dialogs take 150 to 200 ms. Cards settle into place when dropped. The charts don't animate: figures change straight away, never held back by an animation. With "reduce motion" set on the computer, movement is cut to fades.

**Using it without a mouse.** Every control can be reached and used with the keyboard and has a visible Cerulean focus ring. Icon buttons have names for screen readers. The board's keyboard moves are announced.

**Screen size.** Designed for laptop and desktop screens from 1,280 px wide, and usable from 1,024 px.

### 2.10 Words and formats

- **Money** always has its $ sign and whole dollars: `$48,000`. Chart axes use short forms: `$50k`, `$1.2M`. Headline figures, on the dashboard's tiles and the board's header, add a small "USD" after the amount, a space of the figure's size away. Expected revenue is rounded to whole dollars for display.
- **Percentages**: `75%`.
- **Dates**: `Dec 8` in the current year and `Jan 15, 2027` otherwise; times as `2:30 PM`. Recent activity uses "5 min ago", "2 hours ago", "Yesterday", then the date.
- **Labels** are short and in sentence case: "Add deal", "Log activity", "Mark done", "Edit target", "Save", "Cancel". Stage and status names are capitalized: New, Negotiation, Lead, Customer.
- **Messages** are plain and short, with no exclamation marks: "Deal added.", "Changes saved.", "Contact deleted.", "Moved to Won. Close date set to today, Dec 9." Messages after an activity change name its type: "Call logged.", "Call deleted."; an edit says "Changes saved."
- **Empty states** say what's missing and offer the action: "No contacts at this organization yet." with "Add contact".

### 2.11 Speed

- Each API request makes one or two queries, never one per row, and the indexes in 2.4 cover the filters and joins.
- Each table loads its whole list once, then searches, sorts and pages in memory. Only 50 rows are drawn at a time.
- A section's data is asked for as soon as its address opens (2.7), before its screen draws.
- The dashboard is one request. Its two charts are drawn in the frame after its figures and lists (`NextFrame.tsx`), with an empty box of their height until then, so nothing moves (PERF-1). Each follow-up group draws its first 10 (DSH-7).
- The charts take their size from Recharts' `responsive` prop rather than `ResponsiveContainer`, show every axis label (`interval={0}`) so Recharts doesn't measure them, draw the labels as plain SVG text (`AxisTick.tsx`), and get stable props, so they don't draw twice.
- The board's cards are memoized, so a move redraws only the cards that changed. Each column draws only the cards in view, with TanStack Virtual, plus 2 past them. A column's list starts with the height the column will have (the window's height less the board's header and margins), so its first frame already has its cards.
- Icons repeated down a page (row actions, activity types, sort arrows, a card's calendar) are drawn once in an SVG sprite, and each copy is a `<use>` (`components/ui/icon.tsx`). Other icons are Lucide components.
- A tooltip with plain text is a `data-tip` attribute (`tip("Edit")`), shown by one listener in `TooltipProvider`, so a table row doesn't carry its own Radix tooltips. `Tip`, on Radix, is for the rich tooltips on the pipeline bar and the funnel.

### 2.12 Commands and settings

| Command | What it does |
|---|---|
| `npm run dev` | Checks for Node.js 24+ and uv, and if one is missing says which, with a link to its install page. Runs `npm install` when `node_modules` is missing or older than `package-lock.json`, then `uv sync`. Checks that both ports are free and says which is busy if one is. Starts the backend (with reload) and the frontend together through `concurrently`, waits for both and opens the dashboard in the browser. Ctrl+C stops both, on Windows too. It uses only Node's built-ins until the installs are done |
| `npm run seed` | Resets the data to the sample data |
| `npm run seed -- --large` | Resets the data to the large generated set |
| `npm test` | Runs the backend tests, the frontend tests and the end-to-end tests, stops at the first suite that fails, and fails if any test fails |
| `npm run test:backend`, `npm run test:frontend`, `npm run test:e2e` | One suite at a time |

| Environment variable | Default | Meaning |
|---|---|---|
| `ACCOUNTABLE_DB_PATH` | `backend/data/accountable.db` | The database file |
| `ACCOUNTABLE_API_PORT` | `8000` | The backend's port |
| `ACCOUNTABLE_WEB_PORT` | `5173` | The frontend's port |
| `ACCOUNTABLE_TEST_MODE` | not set | `1` turns on the test reset endpoint |

`docs/STATUS.md` says how to install Node.js and uv and how to run the app.

### 2.13 Tests

**Backend (pytest, `backend/tests/`)**, each test on its own temporary database, with today fixed at 2026-12-09 unless it says otherwise:

- `test_app.py`: the app starts, an unknown `/api` path gets a JSON 404, and each fast-serialized reply matches its reply model.
- `test_rules.py`: the stage rules (usual probabilities, a hand-set probability kept until the stage changes, Won and Lost fixed at 100% and 0%, the close date set on Won and Lost and kept on reopening), late deals, follow-up groups, expected value, card positions and when to renumber, and funnel reach.
- `test_db.py`: foreign keys and WAL are on, and the database itself refuses what breaks its checks.
- `test_settings.py`: the target.
- `test_organizations.py`, `test_contacts.py`, `test_deals.py`, `test_activities.py`: adding, reading, changing and deleting each kind of record; the link rules; the stage rules through `PATCH`, with a stage-change entry for each change and none otherwise; each delete-impact count and what each delete does.
- `test_timeline.py`: contents and order of contacts' and deals' timelines (Concern 5).
- `test_pipeline.py`: the board's 30-day window, moves to the top, the bottom and between two cards, renumbering, and the 409 for an out-of-date board.
- `test_dashboard.py`: every figure on a small known data set: months, this month, the open pipeline by stage, funnel reach (including lost deals and skipped stages), recent activity and follow-ups.
- `test_seed.py`: the sample data matches SMP-3 on several fixed todays (mid-month, the 1st, the last day of a month, January 1, February 29, 2028), two loads on the same day are identical, the large set has its counts, and seeding works while another connection is open.
- `test_persistence.py`: the data is still there after the app is started again on the same file, a new file gets the sample data, and the reset route exists only in test mode.
- `test_speed.py`: with the large set, every endpoint answers in under 100 ms.

**Frontend (Vitest)**, run in a time zone behind UTC (`TZ=America/Los_Angeles`) so a date that slips by a day shows up. Charts aren't unit tested, because Recharts draws nothing in jsdom: their data is tested in `features/dashboard/shape.ts`.

- `lib/*.test.ts`: formats, days, late deals, follow-up groups, the stage table and its colors, table search and sorting (stage and status order, empty values last), the changed fields for an edit, every delete dialog's wording, and the board's figures, a deal after a move and the cards above and below a drop.
- `components/*.test.tsx`: the table (search, sort, paging, the address), the timeline and the form that logs an activity.
- `features/*/schema.test.ts` and the form tests: each form's rules, the deal form's stage, probability, close date and main contact, and the contact form's warning.
- `features/contacts/ContactsPage.test.tsx`: the status filter with search.
- `features/dashboard/shape.test.ts`: progress, months met, "so far", the funnel's share of New and the pipeline visual's proportions.
- `App.test.tsx`: the rail, tab titles and "Page not found".

**End to end (Playwright Test, in `e2e/`)**: Playwright starts the backend on port 8100 and the frontend on port 5273, with `ACCOUNTABLE_TEST_MODE=1` and the database file `e2e/.data/test.db`, never reusing a running server, so they never meet the user's app or data. The frontend is started with Vite's `--bypass-lock`, so the tests can run while `npm run dev` is open. Global setup refuses to run if the test database is the user's, and loads each screen once so Vite's first compile doesn't count against a test. The tests use the installed Google Chrome at 1,440 by 900, with one worker. Each spec file resets the data before it starts, and the files run one at a time. Every test fails if the browser's console shows an error or a request leaves the computer; a test can name the one console error it provokes on purpose, such as a 404. Warnings are fixed rather than filtered.

- `app.spec.ts`: `/` opens the dashboard; the rail's five sections, each opening its screen and naming the tab; "Page not found"; the fonts load from the app and nothing is fetched from outside.
- `organizations.spec.ts`, `contacts.spec.ts`, `deals.spec.ts`: add, search, sort, edit and delete in each table, with every change still there after a reload; the contact status filter; a contact without an organization; a deal can't be saved without an organization and offers only that organization's contacts; each delete dialog's wording and result; late deals labelled.
- `timeline.spec.ts`: logging, editing and deleting an activity on a contact and a deal; newest first; a deal's activities on its main contact's timeline; stage-change entries with no edit or delete.
- `pipeline.spec.ts`: dragging a card to another column changes its stage and probability, and the deals table shows both; a card dropped higher or lower in its own column stays there after a reload; the board's and columns' figures change at once, before the server replies; a failed move goes back; a deal added in a column starts at that stage; Won sets today's close date and a reopened deal shows late; Won and Lost show only the last 30 days; keyboard moves.
- `dashboard.spec.ts`: lands on the dashboard with sample data; the charts and the pipeline visual are there; the figures match the API; changing the target, winning a deal and logging a follow-up each change the dashboard; marking a follow-up done removes it, and Undo brings it back.
- `speed.spec.ts`: with the large data set, opening each screen, searching, sorting and a pipeline move, each under 200 ms. Each is timed inside the page, from the event that starts the action to the first frame that shows the result, as the median of five. It runs last, as its own Playwright project (`speed`) after the rest (`app`) have passed.

**By hand, before a change is called done** (QA-3): someone uses what it touches in a real browser the way a salesperson would, checks each screen by eye against the brand and the design reference, and sees no errors in the browser's console.

### 2.14 Design reference

**Mockup B: Scoreboard**, chosen on December 9, 2026: `docs/mockups/b-scoreboard.html`, with its screenshot `docs/mockups/b-scoreboard.png`. It shows the dashboard and the pipeline at 1,440 px wide, and the other screens follow its shell, panels, type and controls. It was chosen for the board's look: each column's header is a panel in its stage's tint showing the column's share of the open value, and dragging a card shows clearly where it will land. The other two mockups, A: Work first and C: Open canvas, are kept in `docs/mockups/` for reference only.

Where this file and the mockup differ, this file is right. The mockup's sample figures are only examples.

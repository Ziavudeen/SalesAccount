# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

Read `docs/spec.md` first. It describes the whole product as it stands today, and it's the authority on how Accountable behaves.

- `docs/TECH_STACK.md`: the stack
- `docs/STANDARDS.md`: the coding standards. Follow them in all code you write or change
- `docs/STATUS.md`: how to run it, what's done so far and what's next

## Changes

Each change has its own branch and a folder named after the branch, `docs/changes/<branch name>/`, holding its `intent.md` (what the change is for) and `plan.md` (how it's built). Read only the current change's folder: the one named after the current branch (`git branch --show-current`). If there's no folder for the current branch, there's no intent or plan to read. The other folders are records of past changes: don't read them, and don't treat them as describing the product.

Update `docs/STATUS.md` when you finish a piece of work

## Testing

- `npm test` runs every test: the backend's (pytest), the frontend's unit tests (Vitest), then the end-to-end tests (Playwright in Chrome), which end with the speed checks in `e2e/speed.spec.ts`. It stops at the first suite that fails and exits with an error, so it passes only when every test passes.
- Run `npm test` before you call a piece of work finished, and make it pass. It takes about five minutes. Nothing else needs to be running: the end-to-end tests start their own copy of the app on ports 8100 and 5273, with their own database.
- One suite at a time: `npm run test:backend`, `npm run test:frontend`, `npm run test:e2e`.

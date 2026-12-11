# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/intent.md`: what we're building
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far

Update `docs/STATUS.md` when you finish a piece of work

## Testing

- `npm test` runs every test: the backend's (pytest), the frontend's unit tests (Vitest), then the end-to-end tests (Playwright in Chrome), which end with the speed checks in `e2e/speed.spec.ts`. It stops at the first suite that fails and exits with an error, so it passes only when every test passes.
- Run `npm test` before you call a piece of work finished, and make it pass. It takes about five minutes. Nothing else needs to be running: the end-to-end tests start their own copy of the app on ports 8100 and 5273, with their own database.
- One suite at a time: `npm run test:backend`, `npm run test:frontend`, `npm run test:e2e`.

No code yet.

## Done

- **Plan:** `docs/intent.md` updated after an interview with the student. It now covers the deleting rules, which links are required, stage probabilities, close dates on Won/Lost, follow-up due dates, timelines, the Won/Lost columns on the board, a monthly sales target, the sample data's business and size, and a speed target.
- **Design, spec:** `docs/spec.md` written: numbered requirements, the design (database, API, screens, brand applied, commands, tests) and a map from each success criterion to its requirements and tests. It opens with 9 concerns, each with a recommendation, and a list of smaller decisions.
- **Design, mockups:** three mockups of the dashboard and pipeline in `docs/mockups/`, each an HTML file with a Playwright screenshot beside it: A Work first, B Scoreboard, C Open canvas. `docs/mockups/README.md` compares them and lists where they differ from the spec.
- **Design, chosen mockup:** B: Scoreboard, for the board's look. `docs/spec.md` records the choice and the reason, and its screens (2.8) and colors (2.9) now follow B: the Midnight rail and scoreboard, and the chart shades.
- **Build, plan:** `docs/plan.md` written in four sections: the files that change, the order of work in 10 phases (0 to 9, each ending with `npm test` green and a commit), 16 risks with mitigations, and the proof: every backend, frontend and end-to-end test file with what it proves, the checks by hand, and a map from each success criterion to its proof. It assumes the recommendations for the 9 concerns in `docs/spec.md`.

## Next

- **Design:** answer the 9 concerns at the top of `docs/spec.md` if they're still open. The plan's Risk 1 says which phases change if one is answered differently.
- **Build:** question `docs/plan.md`, then build the MVP from it in a fresh session, starting at Phase 0.

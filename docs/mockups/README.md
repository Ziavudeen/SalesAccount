# Mockups

Three looks for the MVP's dashboard and pipeline, following `docs/spec.md` and the brand skill. Each HTML file shows both screens at 1,440 px wide, and its screenshot sits beside it.

| Mockup | Files | In short |
|---|---|---|
| A: Work first | `a-work-first.html`, `a-work-first.png` | White sidebar, as the spec describes. The dashboard opens on the day's follow-ups in three columns, then the month against its target and the charts. On the board, each stage is a lightly tinted lane. |
| B: Scoreboard | `b-scoreboard.html`, `b-scoreboard.png` | A Midnight icon rail. A dark scoreboard leads the dashboard: this month as a ring against the target, beside the 12-month revenue line. The open pipeline is one bar split by stage, and the funnel narrows to the centre. The board shows a card being dragged. |
| C: Open canvas | `c-open-canvas.html`, `c-open-canvas.png` | Navigation in a bar at the top, so every screen gets the full width. Figures and charts on the left, follow-ups in a column on the right, recent activity across the bottom. The board's columns sit on the page, and each card shows its probability as a small bar. |

All three use the same sample data (`shared/data.js`), dated Wednesday, December 9, 2026, and the same chart code (`shared/kit.js`), so the differences are in layout and style only. Hovering over a chart shows its figures.

To open one with its fonts, serve the folder: `python -m http.server 8765` from `docs/mockups`, then open `http://127.0.0.1:8765/a-work-first.html`. The mockups load their fonts from Google Fonts; the app will bundle them.

## Differences from the spec to settle when one is chosen

- **Chart shades.** Coral and Marigold are too close to tell apart as chart marks, and Sea Mist bars are faint on white. Charts use a slightly deeper Coral (`#EE7752`) and a darker Sea Mist for Lost (`#A9BCC2`), and every stage in a chart is labelled by name.
- **Mockup B** uses Midnight as a surface (the rail and the scoreboard) in light mode. The brand allows Midnight with Sea Mist text, but doesn't describe dark panels in light mode.
- **Mockup C** replaces the spec's sidebar (2.8, App shell) with a top bar.
- **"Months on target"** in Mockup A is a figure the spec doesn't list. It comes from the same monthly data.

# SBM

Private Android app for two people: a daily check-in with fixed questions and goals, reminders, and
steps and sleep read from the watch. React inside Capacitor, Supabase for data, Vercel for updates.

**Start every session with [`docs/RULES.md`](docs/RULES.md).** It has the working loop, the rules and
the module tracker. After every module go back to it, tick what was built and tested with evidence,
then take the next one. What to build is in [`SPEC.md`](SPEC.md). Notes per module are in
`docs/modules/`.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | App on http://localhost:5280 |
| `npm run check` | Types, lint and unit tests, side by side. Must pass before every commit |
| `npm run db:start` | Local Supabase in Docker, on ports 5532x. Family code there: `local test code` |
| `npm run db:reset` | Rebuilds the local database from the migrations |
| `npm run test:db` | Security and joining tests against the local Supabase |
| `npm run test:e2e` | Browser tests: builds the app, then runs it in Chrome at phone size. Add `04` for one module |
| `node e2e/mcp.mjs 03` | Walks through a module with the Playwright MCP server. Needs `npm run dev` |

## Layout

| Path | Holds |
|---|---|
| `src/domain/` | Every business rule, as pure functions with tests next to them. No React, no network |
| `src/data/` | Sign-in, loading, the copy on the phone, and the outbox that sends changes |
| `src/ui/` | Shared parts. `src/styles/tokens.css` has every colour and size |
| `src/features/` | The screens, one folder each. `src/app/` ties them together |
| `src/native/` | Everything that talks to Android |
| `e2e/` | Browser tests, one file per module, and the MCP walks |
| `supabase/` | Migrations, the `join` function, and their tests |
| `design/` | The five canvases. Graphite, number 5, is the one in use |
| `docs/` | Rules and tracker, one note per module, phone setup |

## Conventions

- A day is a `YYYY-MM-DD` string in the phone's own time (`src/domain/day.ts`). Never use
  `toISOString()` on "now" to get a day.
- Goals are copied into each check-in. Score a day with its own copy, never with today's goals.
- Scores, stars and streaks are never stored. `buildHistory()` works them out from the rows.
- `src/domain/testing.ts` has `perfect(day, change)` for tests.
- Screens change data only through `useMe().save()`, which keeps it safe without internet.
- A new table needs row security, explicit grants and privacy tests in the same commit.
- Interface text uses plain words and sentence case. It says "fiber" and "litres".
- Commits go straight to `main`, one module at a time, and only when `npm run check` passes.

## Never in this repository

It is public. No real names, emails, weights or health data, no family code, no keys, no keystore.
`.gitignore` covers `.env*`, `private/`, `*.jks` and `*.apk`.

## Design skills

Hallmark and ui-ux-pro-max are used for all interface work. They are installed locally in
`.claude/skills/` and not committed. Before finishing a screen run:

```
node .claude/skills/hallmark/scripts/sloplint.mjs <files> --scope app
```

# SBM

Private Android app for two people: a daily check-in with fixed questions and goals, reminders, and
steps, sleep and workouts read from the watch. React inside Capacitor. A small server and its Postgres on Vercel.

**Start every session with [`docs/RULES.md`](docs/RULES.md).** It has the working loop, the rules and
the module tracker. After every module go back to it, tick what was built and tested with evidence,
then take the next one. What to build is in [`SPEC.md`](SPEC.md). Notes per module are in
`docs/modules/`.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | App on http://localhost:5280 |
| `npm run check` | Types, lint and unit tests, side by side. Must pass before every commit |
| `npm run db` | The server with a test database, on port 55321, empty at every start. No Docker |
| `npm run test:db` | Server and security tests. Starts its own server |
| `npm run test:e2e` | Browser tests: builds the app, then runs it in Chrome at phone size. Add `04` for one module |
| `node e2e/mcp.mjs 03` | Walks through a module with the Playwright MCP server. Needs `npm run dev` and `npm run db` |
| `npm run motions` | A page to try every motion by hand |
| `SBM_COPY=1 npm run …` | The same, for a second copy of the project, such as a git worktree. Moves every port by 100 (`scripts/ports.mjs`) |

## Layout

| Path | Holds |
|---|---|
| `src/domain/` | Every business rule, as pure functions with tests next to them. No React, no network |
| `src/data/` | Sign-in, loading, the copy on the phone, and the outbox that sends changes. `phone.ts` is for a copy without a database, which can only be tried |
| `src/ui/` | Shared parts. `src/styles/tokens.css` has every colour and size |
| `src/features/` | The screens, one folder each. `src/app/` ties them together |
| `src/native/` | Everything that talks to Android |
| `e2e/` | Browser tests, one file per module, and the MCP walks |
| `server/` | The whole server, its migrations, and their tests. `api/index.ts` is where Vercel calls it |
| `design/` | The five canvases. The words and pillars of number 5, Graphite, are in use, on glass and black (`docs/design.md`). `motion/` is the page with every motion |
| `docs/` | Rules and tracker, colours and type (`design.md`), motion, one note per module, phone setup |
| `.github/workflows/` | All tests again on GitHub, against a Postgres like the live one |

## Conventions

- A day is a `YYYY-MM-DD` string in the phone's own time (`src/domain/day.ts`). Never use
  `toISOString()` on "now" to get a day.
- Goals are copied into each check-in. Score a day with its own copy, never with today's goals.
- Scores, stars and streaks are never stored. `buildHistory()` works them out from the rows.
- A number that changes is a `Roll`, a save is a `SaveButton` with `useSaver()`. Springs come from
  `src/ui/springs.ts`. What moves by itself uses them as CSS (`slide spring-move` in `app.css`, `Arrive` for
  pages), so it stays smooth while React works. Motion is for what a finger holds, and for what grows out of something.
- `src/domain/testing.ts` has `perfect(day, change)` for tests. With the test clock held still, a page
  loaded a second time animates nothing: move around inside the app instead of using `page.goto` again.
- Goal limits, and the sentences that say what is on target, live in `src/domain/goals.ts`.
- What counts as a workout, its name and its type live in `src/domain/workouts.ts`, by Health Connect's own
  numbers. The phone sends every session, so a change there needs no new app.
- Screens change data only through `useMe().save()`, which keeps it safe without internet.
- A new table needs row security, explicit grants, its columns in `server/days.ts`, and privacy tests in
  the same commit. A migration that has reached `main` is never edited: add the next one.
- Files in `server/` import each other with `.ts` at the end, because Node runs them as they are.
- Interface text uses plain words and sentence case. It says "fiber" and "litres".
- No colour, font or motion that is not in `docs/design.md` or `docs/motion.md`. New ones need the
  owner's yes.
- A module is finished before the next one is merged. Push to `next`, wait for GitHub's tests (`gh run watch`), then push the same
  commit to `main`.

## Never in this repository

It is public. No real names, emails, weights or health data, no keys, no keystore.
`.gitignore` covers `.env*`, `private/`, `*.jks` and `*.apk`.

## Design skills

Hallmark and ui-ux-pro-max are used for all interface work. They live in `.claude/skills/` and are not
committed. To install them, copy `skills/hallmark` from github.com/nutlope/hallmark and
`.claude/skills/ui-ux-pro-max` from github.com/nextlevelbuilder/ui-ux-pro-max-skill. Before finishing
a screen run:

```
node .claude/skills/hallmark/scripts/sloplint.mjs <files> --scope app
```

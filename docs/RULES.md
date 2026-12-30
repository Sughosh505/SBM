# Working rules and module tracker

This is the document the coding agent returns to after every module. It holds the rules of the
build and the one list of what is done. If something is not ticked here, it is not done, whatever
a chat message or a commit title says.

## The loop

1. Open this file. Take the first module that is not fully ticked.
2. Read that module's section in [`SPEC.md`](../SPEC.md). Build only what it says.
3. Build it, with unit tests for every rule that has a number in it.
4. Test it: `npm run check`, then the module's Playwright tests and its Playwright MCP walk
   (`node e2e/mcp.mjs NN`) against the test database. Open the screenshots and look at them.
5. Tick the module below and write the evidence: test counts and what was looked at.
6. Update `SPEC.md` if a decision changed, `CLAUDE.md` if a command or convention changed,
   `docs/motion.md` if something moves, and write `docs/modules/NN-name.md`.
7. Commit and push to `next`. GitHub runs every test again, there against a Postgres like the live one.
   When it is green, push the same commit to `main`, then go back to step 1. Vercel puts `main` online.

## Rules

**Truth**

- Never tick a box from memory. Tick it from a command that ran in this session.
- Read a file before describing it. Check a package's installed version and its own docs in
  `node_modules` before using its API.
- A skipped or failing test is written down as skipped or failing.
- If the code and the spec disagree, stop and fix one of them in the same change.

**Scope**

- Version 1 is what `SPEC.md` lists. New ideas go under "Later" in the spec, not into the code.
- Business rules live in `src/domain/` as pure functions with tests. Screens only show them.

**Privacy and safety**

- This repository is public. No names, emails, weights, screenshots of real data, keystore or
  database address, ever. Local secrets live in files that `.gitignore` covers.
- Every table has row level security and a test that a second person cannot read or write it.
- Test accounts exist only in test databases. Never create them in the live one.
- Docker stays off on the owner's computer. `npm run db` runs the server and a real Postgres without it.

**The people using it**

- Two people, reading on a phone in the evening, possibly without glasses. Body text is 17 px or larger, tap
  targets are 48 px or larger, contrast is 4.5:1 or better.
- One question per screen. Plain words. Nothing scolds: a missed day is quiet, not red.
- Every animation has a reduced motion version, and nothing waits for an animation to finish.

**Design**

- The design is glass on black, `docs/design.md`. Do not drift from it.
- No colour or font is invented. Every one is a token in `src/styles/tokens.css` and a row in
  [`design.md`](design.md). A new one needs the owner's yes first.
- Every motion is a row in [`motion.md`](motion.md), and uses one of its four springs.
- No tracked capitals, no middle dots joining facts, no emoji as icons, no purple to blue gradient.

## Tracker

A module is done when all three boxes are ticked.

| # | Module | Built | Tested | Pushed | Evidence |
|---|---|---|---|---|---|
| 0 | Foundation: tooling, docs, tokens, app shell | [x] | [x] | [x] | Tested through module 3. Design linter: 0 failures. Outbox has 6 tests of its own |
| 1 | Rules engine: days, scoring, stars, stats, badges | [x] | [x] | [x] | 97 unit tests pass. 12 rules broken on purpose, all 12 caught |
| 2 | Server, database and security | [x] | [x] | [x] | Rebuilt as a server of our own, because no Supabase project was free. 59 server tests pass, here and on GitHub against Postgres 18. 21 protections taken out one at a time, 20 caught, the other cannot show with a single connection |
| 3 | Sign-in, joining and first setup | [x] | [x] | [x] | 10 browser tests pass, MCP walk 03 passes, 108 unit tests pass. Looked at 8 screens, 3 of them with the largest text. All ten goals are now set during the setup, tested up to the saved row |
| 4 | Daily check-in | [x] | [x] | [x] | 12 browser tests pass, MCP walk 04 passes, 129 unit tests pass. The walk found that the page stayed blocked while the help sheet slid away. Fixed, with a test. Looked at 10 screens. The questions and answers are now word for word those of the owner's video |
| 5 | Home | [x] | [x] | [x] | 11 browser tests pass, MCP walk 05 passes, 141 unit tests pass. The tests found taps lost behind the header and an endless loading page without internet. Both fixed. Looked at 17 screens, and at three motions frame by frame. Later, on the owner's word: the tiles show today only, checked by the same 11 tests |
| 6 | Food guide | [x] | [x] | [x] | 3 browser tests pass, MCP walk 06 passes, 141 unit tests pass. Looked at 8 screens, 2 of them with the largest text |
| 7 | Stats and weekly trends | [x] | [x] | [ ] | 11 browser tests pass, MCP walk 07 passes, 238 unit tests pass. 12 rules broken on purpose, all 12 caught. Past weeks were held to today's goals and watch-only days counted as stars, both fixed. Looked at 18 screens, 4 of them with the largest text. Design linter not run. Bars with target lines and the BMI scale since, looked at in 8 screens. The design linter was not run on them |
| 8 | Profile, goals and help | [x] | [x] | [x] | 10 browser tests pass, MCP walk 08 passes, 187 unit tests pass. The limits are read from the migration by a test. Looked at 21 screens, 9 of them with the largest text |
| 9 | Reminders | [x] | [x] | [ ] | 7 browser tests pass against a pretend phone, MCP walk 09 passes. No alarm has rung on a real phone yet |
| 10 | Steps and sleep from the watch | [x] | [x] | [ ] | 7 browser tests pass against a pretend phone, MCP walk 10 passes. One of them watches the steps on Home go up while nobody touches the phone. On GitHub's emulator sleep, permissions and the daily total of steps pass. Not tried with a real watch yet |
| 11 | Android app, signing and updates | [x] | [x] | [ ] | On GitHub's emulator the signed app installs, fetches the live pages and keeps them, opens without internet, and takes a newer app over the old one with the same key. 3 browser tests pass. Not tried on a real phone yet |
| 12 | Live server and database on Vercel | [ ] | [ ] | [ ] | Online since 26 December 2026. A Neon database is connected, its tables were made by the build, and `/api` answers ok. No account has been tried on it yet |
| 13 | Full regression, accessibility and docs | [ ] | [ ] | [ ] | |
| 14 | Speed, and motions 28 to 33 | [x] | [x] | [ ] | 245 unit, 78 browser and 59 server tests pass, MCP walks 03 to 10 pass. Measured before and after, in [`14-speed.md`](modules/14-speed.md). Two mistakes made on purpose in the saving of steps, both caught. Looked at 20 screens, and at the slides in slow motion. A stray dot in front of a waiting tick was found that way and fixed. Design linter not run. GitHub first failed on a step of a Home test that was wrong on Mondays, for the app before this module too. Fixed. Not tried on a real phone |
| 15 | Meals, added one by one during the day | [x] | [x] | [ ] | 262 unit, 85 browser and 71 server tests pass, MCP walks 04, 05, 06, 08 and 15 pass. 11 rules broken on purpose, 10 caught. The other was a condition that did nothing, and is gone. Looked at 9 screens, 2 of them with the largest text. Design linter not run. On a branch of its own, so GitHub's tests have not run. Not tried on a real phone |
| 16 | Workouts from the watch: in the check-in, on Home and in Stats | [x] | [x] | [ ] | 283 unit, 93 browser and 82 server tests pass, MCP walks 04, 05, 07, 10 and 16 pass. 24 rules broken on purpose, all 24 caught. On GitHub's emulator a run, a walk and weights are read back from the real Health Connect, and the signed app installs. Looked at 11 screens, 2 of them with the largest text. Design linter not run. Needs a newly installed app, `level` is 2. Not tried with a real watch |

## Waiting on the owner

- Setting up the accounts on the live app, and trying it on a phone.
- Installing the Android app, with real alarms and a real watch. For module 16: one recorded workout on the OnePlus and one on
  the Samsung watch, to see that both arrive.
- Keeping the signing key (`sbm.p12` and `sbm-password.txt`) safe, with a backup.

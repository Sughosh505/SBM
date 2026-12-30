# SBM

A private daily check-in app for two people. Every evening it asks a short set of fixed questions
about sleep, steps, exercise and food, compares the answers with goals set in advance, and shows how
the week is going. Food is counted in servings, not calories.

- Android app, installed as an APK
- Steps, sleep and workouts come from the watch through Health Connect
- Reminders are scheduled on the phone and work offline
- Data lives in a Postgres database, where each person can reach only their own rows
- New screens arrive by themselves from Vercel, without reinstalling

## Status

Being built one module at a time. The tracker in [docs/RULES.md](docs/RULES.md) says what is done and
tested. The full specification is in [SPEC.md](SPEC.md).

## Working on it

Needs Node 22.12 or newer.

```
npm install
npm run dev
npm run check
```

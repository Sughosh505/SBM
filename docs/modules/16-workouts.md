# Module 16: Workouts from the watch

The owner asked on 30 December 2026 whether SBM can tell what kind of training was done from the watch, and fill it
in. They use a OnePlus and a Samsung watch. They decided that a walk is not exercise, and that what was recorded as
exercise counts.

Heart rate alone cannot tell a run from a bike ride, so SBM does not guess. The watch's own app names every
workout, and shares it with Health Connect.

- **"Did you exercise today?"** starts at Yes when there was a workout, and **"Which type of exercise?"** at the
  type that its kind settles. Below both stands what the watch recorded, such as "On your watch: Run 32m".
- **No workout says nothing.** The question stays open, because a watch that was not worn is not a missed day.
- **How intense it was** is always asked.
- **An answer by hand wins.** Once saved, the answers about exercise stay as they are, unlike steps and meals.
- **The Watch page** shows the last workouts and asks for the permission. Someone who had already allowed steps
  and sleep has to allow workouts once.

## Home and Stats

The owner asked for these on the same day, and for the questions of the check-in to stay as they are.

- **The Exercise tile** says "Run 32m" as soon as the watch has it, where it said "Nothing yet". After the check-in it
  shows the answer, with the workouts below it.
- **A day of the week row** shows its workouts, with and without a check-in.
- **Stats** has "On your watch" below the exercise chart: each kind of workout, how often and how long, for the week or
  for the eight weeks.
- **Counting**: `moved()` in `src/domain/history.ts` says whether a day had exercise. The check-in decides, and without
  one the watch does, the way it is with steps and sleep. Stars still need a check-in.
- The line "2 of 4 days done this week" inside the check-in counts check-ins only, as before.

## Rules

`src/domain/workouts.ts` has the list of kinds, by Health Connect's own numbers: which ones are exercise, what they
are called, and their type. Walking and guided breathing are left out. `src/domain/watch.ts` puts workouts into days:

- A workout belongs to the day it was started on.
- Of those that share time only one counts, because two apps may both record the same run. One that says what
  it was goes before "other workout", then the longest wins.
- Shorter than a minute is a mistake, and longer than a day was never ended.

SBM does not look at whether a workout was started by hand or noticed by the watch itself. A run that the watch
noticed counts.

## Table

`health_days` has a column `workouts`, a list of kinds and minutes. Empty means that the watch was read and had none,
and nothing means that it is not known. A workout deleted on the watch goes away here too.

## The phone's side

`HealthReader.kt` reads every session, whatever its kind, and the pages decide. So a change of the rules needs no new
app. This module itself does: `level` is 2, because Android has to be told about the permission.

## What to build on it

The rows are there for whatever comes next, see "Later" in the spec. Heart rate, distance and pace each need a
permission of their own, and with it a new app.

## Tests

`e2e/16-workouts.spec.ts`, 8 tests against a pretend phone: a run up to the saved check-in, a walk and nothing at all,
workouts that arrive while the question is open, answers by hand, a no that becomes a yes, the Watch page with
the largest text, Home before and after the check-in, and Stats for one week and eight. The counting is in
`src/domain/stats.test.ts`. Rules in `src/domain/workouts.test.ts` and `watch.test.ts`, the column in `server/tests`.
`HealthReaderTest.kt` asks the real Health Connect of an emulator, on GitHub.

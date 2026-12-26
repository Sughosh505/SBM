# Module 7: Stats and weekly trends

`/stats` shows how it is going, in two views. **Effort** is one week, or eight weeks at a time.
**Progress** (`/stats?view=progress`) is weight and badges.

- **Weeks**: arrows back to the week the person joined. The row with the week stays at the top while the
  charts go by. In the 8 week view the arrows move eight weeks, and going back to single weeks opens the
  one the eight ended with.
- **Twelve charts**: day score, sleep, steps, exercise and food points, then the seven food questions. Each
  has its average, the goal as a band, how often the goal was reached and how the average compares with the
  time before. The tiles of Home lead to their own chart (`/stats#sleep`).
- **Exercise** has bars: taller was harder, a couch is a rest day, a cross is a day without. In the 8 week
  view a bar is a week, counted in days, with the weekly goal as a dashed line. What kind it was stands
  below the bars.
- **Reading a day**: slide along a chart or tap it. The same day again, or another chart, brings the average
  back. Each chart is a real slider for the keyboard and a screen reader, and has a table that is only read
  aloud.
- **Weight**: how far from the start, the road with its stops, BMI when the height is known, and every
  weigh-in at its own date. This chart does not start at zero, so the kilos are written next to it.
- **Badges**: eight, with how far along the rest are. One that was earned since the last look flips over.
  Which ones were seen is kept on the phone (`sbm.badges.<person>`), as names of badges only.

## What a chart may say

The rules are in `src/domain/stats.ts`, `chart.ts` and `trendText.ts`, with tests.

- A day without an answer is a hole in the line and a small dash. It is never zero and not in the average.
- Every day has the goal of that day behind it. A day without a check-in has the goals of the check-in before
  it, and today and later have the goals in force now (`goalsOn` in `history.ts`).
- Steps and sleep from the watch count in the average also without a check-in, and earn no star.
- Steps of today are drawn, but are not in the average until the check-in is done, because the day goes on.
- Exercise of this week is not compared with a whole week. The running week and the week someone joined are
  not in the 8 week average of exercise.
- Comparisons use the numbers as they are shown, and never say whether more is good.

## Tests

`e2e/07-stats.spec.ts`, 10 tests: every chart against the rules and the way in from Home, holes and watch
numbers, a goal that changed midweek, reading a day by finger, tap and keyboard, bending and drawing once,
eight weeks, weight with BMI and badges, someone new, one check-in and one weight, and the largest text
without motion.

## Found on the way and fixed

- The goal of today was used for every past week. Now each day and each week has its own.
- Days with only watch numbers were counted as stars.
- The badge for a week of walking left out days without a check-in, so Home could say the weekly goal was
  reached while the badge did not.
- Without motion, the four colours of a badge were drawn over each other as one full ring.

# Module 7: Stats and weekly trends

`/stats` shows how it is going, in two views. **Effort** is one week, or eight weeks at a time.
**Progress** (`/stats?view=progress`) is weight and badges.

- **Weeks**: arrows back to the week the person joined. The row with the week stays at the top while the
  charts go by. In the 8 week view the arrows move eight weeks, and going back to single weeks opens the
  one the eight ended with.
- **Twelve bar charts**: day score, sleep, steps, exercise and food points, then the seven food questions. The
  target is a dashed line, at the height where a bar starts to count. Protein, starch and hunger have two, and
  a bar on target ends between them. For fun foods and milk the target is to stay at or below the line. Bright
  bars reached the target, dim ones did not. Above the bars stands the average, below them how often the target
  was reached and how the average compares with the time before. The tiles of Home lead to their own chart (`/stats#sleep`).
- **Exercise**: taller was harder, a couch is a rest day, a cross is a day without. In the 8 week
  view a bar is a week, counted in days, and the line is the weekly goal. What kind it was stands
  below the bars.
- **Reading a day**: slide along a chart or tap it. The same day again, or another chart, brings the average
  back. Each chart is a real slider for the keyboard and a screen reader, and has a table that is only read
  aloud.
- **Weight**: how far from the start, the road with its stops, and the last 16 weigh-ins as
  bars with the next stop as a line. They do not start at zero, so the kilos are written next to them.
- **BMI** (`src/domain/bmi.ts`): the five ranges of the World Health Organization on a half circle with a needle,
  the range someone is in, which side of normal that is and how many kilos from its edge, every range in kilos
  for their height, and what BMI cannot tell. Without a height the tile asks for it.
- **Badges**: eight, with how far along the rest are. One that was earned since the last look flips over.
  Which ones were seen is kept on the phone (`sbm.badges.<person>`), as names of badges only.

## What a chart may say

The rules are in `src/domain/stats.ts`, `chart.ts` and `trendText.ts`, with tests.

- A day without an answer has no bar, only a small dash. None at all still has a sliver of a bar. It is never zero and not in the average.
- Every day has the goal of that day behind it. A day without a check-in has the goals of the check-in before
  it, and today and later have the goals in force now (`goalsOn` in `history.ts`).
- Steps, sleep and workouts from the watch count also without a check-in, and earn no star. The watch does not say how
  intense a workout was, so its bar only just reaches the line, and the card says so.
- Steps of today are drawn, but are not in the average until the check-in is done, because the day goes on.
- Exercise of this week is not compared with a whole week. The running week and the week someone joined are
  not in the 8 week average of exercise.
- Comparisons use the numbers as they are shown, and never say whether more is good.

## Tests

`e2e/07-stats.spec.ts`, 12 tests: every chart against the rules and the way in from Home, holes and watch
numbers, a goal that changed midweek, reading a day by finger, tap and keyboard, growing once and moving to another week,
eight weeks, weight, BMI on every side of normal, badges, someone new, one check-in and one weight, the way
the two views slide, and the largest text without motion.

## Found on the way and fixed

- The goal of today was used for every past week. Now each day and each week has its own.
- Days with only watch numbers were counted as stars.
- The badge for a week of walking left out days without a check-in, so Home could say the weekly goal was
  reached while the badge did not.
- A test tapped Food and Stats so fast that it never left Stats, 4 times in 40 on a busy computer. It now waits for
  Food.
- Without motion, the four colours of a badge were drawn over each other as one full ring.

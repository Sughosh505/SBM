# 1. Rules engine

Every rule with a number in it, as pure functions in `src/domain/`. Screens only show results.

| File | Answers |
|---|---|
| `day.ts` | What day is it, which check-in is open, was a day missed |
| `questions.ts` | Which questions, in which order, in which words, and how sliders move |
| `score.ts` | On target, close or off; food points; stars; day score |
| `history.ts` | Totals, streaks and the week shown on Home |
| `stats.ts` | Trends per question, by day and by week |
| `weight.ts` | Weigh-in due, BMI, next milestone |
| `badges.ts` | Which badges are earned and how far the others are |
| `reminders.ts` | Which notifications to put on the phone, for the next 30 days |
| `format.ts` | How numbers, dates and choices are written |

## Things that are easy to get wrong

- **The morning after.** A check-in stays open until 18:00 the next day. Someone filling in Friday on
  Saturday morning must be asked about "yesterday" and "Thursday night". `ask()` handles this.
- **Clock changes.** Day sums run at noon UTC. The tests walk through all of 2026 in four time zones.
- **Rest days.** The fourth rest day in a week with a goal of four exercise days earns no star. It
  depends on the days before it, so `scoreDay` needs the whole list.
- **Old goals.** A past week is compared with the goals stored in its own check-ins.

## Tests

`npm test`. Twelve rules were also broken on purpose, one at a time, and the tests caught all twelve.

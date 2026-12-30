# Module 15: Meals

The owner asked on 30 December 2026 for a tab where the servings of each meal are added after it was eaten, so
that the check-in in the evening starts from the sum. They chose a tab of its own, one count of water for the
day, and that a saved check-in goes along with meals added later.

`/meals` has:

- **The sum** of protein, fiber, starch, fun foods and milk or curd, next to the person's goals.
- **Breakfast, lunch and dinner**, and up to 12 more meals with a name. Each opens a sheet with plus and minus in half
  servings. "Remove this meal" takes one away.
- **Water**, one glass of 250 ml with each tap.
- **Yesterday**, until 6 pm, while its check-in is still open.

## How the check-in follows

- `src/domain/meals.ts` adds a day up. Any food at all answers all five questions about food, with 0 for what no
  meal had. Without food they are asked as before. Water stands on its own.
- `from_meals` in a check-in names the answers that follow the meals. `buildHistory()` puts the sum in their
  place, the way it does with steps from the watch, so the stored number may be older than the one shown.
- An answer set by hand is not in that list and stays. The check-in offers "Use 2.5 from your meals" to go back,
  and Meals says which numbers of the check-in are kept apart.
- A check-in from before this module has no list, so nothing in it moves.
- A sum stops at 8, the most the check-in can hold.

## Table

`meals` has one row per person, day and meal. Names of meals are a fixed set (`extra-1` to `extra-12` for those of
one's own), so a day cannot grow without end. Nothing is deleted: a meal that was taken away is a row of zeros.
Water is the row `water`, and the database keeps food and water apart. Each meal is sent alone, so two of them
added without internet cannot replace each other.

## Tests

`e2e/15-meals.spec.ts`, 7 tests: the sum up to the saved check-in, a dinner after the check-in, changing and taking
away, yesterday until 6 pm, no internet, a copy on the phone from before this module, and the largest text without
motion. Rules in `src/domain/meals.test.ts` and `src/features/checkin/draft.test.ts`, the table in
`server/tests`.

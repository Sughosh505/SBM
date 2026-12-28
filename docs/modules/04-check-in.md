# Module 4: Daily check-in

`/check-in` asks one question per screen. Opened again after saving, it shows all answers, and any of
them can be changed until the check-in closes.

- **Amounts** (sleep, steps, servings, water): the last six days and today as bars, the goal as a dashed
  line, the number in large figures, and the ruler. The bar follows the finger. Tap the number to type.
- **Reaching a goal**: the line lights up and a star pops, for sleep and steps. A single food earns no star
  of its own, so there it is a tick. Sleep within an hour of the goal and 95% of the steps already earn the
  day's star, and the words under the number say so.
- **Sleep** has a moon that climbs behind the bars with every hour. **Water** has a glass that is full at
  the goal, and sloshes.
- **Choices** (exercise, kind, effort, hunger): large cards. The mint fill slides to the picked one.
- **Changing an answer** leads back to the list where the person left it, and that answer lights up once.
- **Watch numbers** are filled in and keep following the watch until the person changes them. One tap
  goes back to the watch.
- **Help** on every food question opens the serving list from the food guide.
- **Half finished** check-ins stay on the phone and open at the same question.
- **Saving** never waits longer than four seconds. Without internet the finish screen says that the
  check-in is on the phone and will be sent.
- **The finish** fills the four bars of the SBM mark with the day and drops a star on each goal reached.
  Four stars bring confetti, except with reduced motion.

The rules are in `src/domain/questions.ts`, `verdict.ts` and `score.ts`. A test walks every stop on every
food ruler and checks that the words on screen never disagree with the scoring.

## Tests

`e2e/04-check-in.spec.ts`, 12 tests: a whole check-in by hand, watch numbers, a half finished one, saving
without internet in two ways, changing answers, a refused save, the next morning, the first day, the
help sheet, large text, and reduced motion.

## Found by the tests and fixed

- A typed number counted only after leaving the field, so the button said "None" next to "9500".
- Typing very quickly after tapping the number added to the old number instead of replacing it.
- The real radio button was a dot of one pixel, out of reach for someone exploring by touch.

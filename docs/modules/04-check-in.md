# Module 4: Daily check-in

`/check-in` asks one question per screen. Opened again after saving, it shows all answers, and any of
them can be changed until the check-in closes.

- **Amounts** (sleep, steps, servings, water): the last six days and today as bars, the goal as a dashed
  line, the number in large figures, and the ruler. The bar follows the finger. Tap the number to type.
- **Choices** (exercise, kind, effort, hunger): large cards. The mint fill slides to the picked one.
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

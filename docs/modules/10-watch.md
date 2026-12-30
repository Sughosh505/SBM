# Module 10: Steps and sleep from the watch

`/profile/watch` shows whether steps and sleep arrive from Health Connect, asks for permission, and says
what to do when numbers are missing.

- **Reading** happens on every opening, on coming back, when a check-in starts, when Home is pulled down,
  and with "Read again". It covers the last 30 days, and only days that changed are saved.
- **While Home is on screen** today alone is read again every 10 seconds, without a word on the page. A
  number moves as soon as Health Connect has it. How soon that is depends on the watch's own app: SBM
  cannot see a step before that app has shared it.
- **A new number is sent alone.** The days that are already on the phone are not loaded again for it, only
  when a load was cut off by the save (`save` in `src/data/me.tsx`).
- **Steps** are Health Connect's own daily total. **Sleep** belongs to the day it ends on, shared time
  counts once, and sleep that ends after 6 pm is the start of the next night (`src/domain/watch.ts`).
- **Answers** that came from the watch keep following it. Typed ones stay.
- Only steps or only sleep can be allowed. The page then names the one that is missing.
- Up to Android 13 Health Connect is an app of its own, and the page leads to it.

Workouts came with [module 16](16-workouts.md).

The phone's side is `HealthPlugin.kt` and `HealthReader.kt`. They only ask for reading.

## Tests

`e2e/10-watch.spec.ts`, 8 tests against a pretend phone (`e2e/phone.ts`): numbers arriving and following
the watch, steps that go up on Home while someone walks and send nothing but themselves, steps that arrive during a slow load, a check-in that starts with them, connecting half and whole, a missing Health Connect, a
failed read, an empty one, a browser, and the largest text. `HealthReaderTest.kt` asks the real Health
Connect of an emulator, on GitHub.

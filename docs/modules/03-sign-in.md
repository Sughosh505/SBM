# Module 3: Sign-in, joining and first setup

| Screen | What it does |
|---|---|
| `/sign-in` | Email and password. A clear sentence for a wrong password, no internet, or too many tries |
| `/join` | First name, email and password, then straight in. Problems show under their own field |
| `/welcome` | A page each for the sleep, steps and exercise goals, one for the seven food goals, then height, weight and goal weight. The last three can be skipped |

- A phone stays signed in until someone signs out.
- A phone that the server no longer knows goes back to signing in. What was not sent yet stays on the
  phone, and goes out once the same person is back.
- A copy online without a database shows `TryOut` instead of `/sign-in`: a name, then seven weeks of
  examples or a fresh start, all of it kept on that phone.
- Every goal starts at the standard one from `SPEC.md`. Each is saved as its page is passed, so a setup
  that is broken off keeps what was chosen.
- The first weight is also the start of the weight chart.
- Reminders and the watch get their own setup steps in modules 9 and 10, in the Android app only.

## Tests

`e2e/03-sign-in.spec.ts`, 10 tests: joining, both skips, a wrong password, the same email twice, no room
left, no internet, a failed first load, a phone the server no longer knows, a phone that only tried SBM,
the ruler, and large text.

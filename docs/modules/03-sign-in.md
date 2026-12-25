# Module 3: Sign-in, joining and first setup

| Screen | What it does |
|---|---|
| `/sign-in` | Email and password. A clear sentence for a wrong password, no internet, or too many tries |
| `/join` | First name, email, password and the family code, then straight in. Problems show under their own field |
| `/welcome` | The four goals, then height, weight and goal weight. The last three can be skipped |

- A phone stays signed in until someone signs out.
- An account that never joined with the family code sees one page with a way out, and no data.
- The first weight is also the start of the weight chart.
- Reminders and the watch get their own setup steps in modules 9 and 10, in the Android app only.

## Tests

`e2e/03-sign-in.spec.ts`, 9 tests: joining with a wrong and a right code, both skips, a wrong password,
the same email twice, no internet, a failed first load, a stranger, the ruler, and large text.

# Module 8: Profile, goals and help

`/profile` shows who is using SBM and leads to everything about them.

- **You**: name, height and goal weight, each changed in a sheet, within the database's ranges. Skipped
  answers show "Not set". Without a weight from the first setup, the road to a goal weight starts at the
  first weigh-in.
- **Goals** (`/profile/goals`): all ten, each with a sheet that says what counts as on target with it,
  and "Back to the standard goals". The limits and the sentences are in `src/domain/goals.ts`, and tests
  compare them with the migration and with the scoring.
- **Help** (`/profile/help`): thirteen questions, one open at a time, the open one in the address
  (`#stars`). The texts are in `src/features/profile/answers.ts`.
- **Sign out** asks first. With answers still on this phone it says they would be lost, and offers to
  send them.
- `/food#starch` opens that group of the food guide.

## Tests

`e2e/08-profile.spec.ts`, 10 tests: the three details, the limits, all ten goals, a new goal leaving past
days alone, a save without internet, help and its links, signing out with and without unsent changes,
and the largest text without motion.

With the test clock held still, a page loaded a second time (`page.goto`) animates nothing, so a sheet
never slides in. The tests move around inside the app instead.

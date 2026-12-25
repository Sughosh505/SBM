# Module 6: Food guide

`/food` says what one serving is, for everything the check-in asks about.

- **Groups**: protein, fiber, starch, milk or curd, fun foods, water and other drinks. Each shows the
  person's own goal and opens in place into its list of servings and a few tips. Several can be open.
- **A sample day** that adds up exactly to the standard goals. Tap a meal and its part of every goal
  lights up. The bars stay in sight while the meals scroll by.

The content is in `src/domain/guide.ts`, in our own words, and the help sheet in the check-in shows the
same lists. A test keeps the sample day equal to the standard goals.

**To confirm with the owner:** the cup sizes in the starch list were hard to read in the picture they
came from, and so was the line about naan.

## Tests

`e2e/06-food.spec.ts`, 3 tests: the groups with the person's own goals, the sample day, and the largest
text without motion.

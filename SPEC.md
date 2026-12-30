# SBM: specification

SBM is a private Android app for two people. Each evening it asks a short set of fixed questions
about sleep, steps, exercise and food, compares the answers with goals that were set in advance,
and shows how the week is going. There is no calorie counting. Food is counted in servings.

Status of each part: [`docs/RULES.md`](docs/RULES.md). Decisions here are final for version 1
unless marked **open**.

## 1. Shape of the product

| Part | Choice | Why |
|---|---|---|
| Phone app | Android APK, installed directly | Only an installed app can read steps, sleep and workouts from Health Connect, and reminders fire from the phone itself |
| Screens | React and TypeScript, bundled in the APK | Opens instantly and offline |
| Updates | The APK fetches new screens from Vercel and uses them at the next start | A small fix never means reinstalling |
| Data and sign-in | A small server on Vercel with a Postgres database (Neon) | One free project of its own. Row level security keeps each person's data their own |

The web build on Vercel hosts the updates. It also works in a browser, without a watch or
reminders. A build that has no database yet can be tried: it keeps everything on the phone.

## 2. The day

- The check-in for a day opens at 18:00 that day and closes at 18:00 the next day. So exactly one
  check-in is open at any time: today's from 18:00, yesterday's before that.
- Answers can be changed until the check-in closes. After that the day is read only.
- A day that closed without a check-in is shown as missed. Days before the person joined are not.
- "Last night's sleep" on day D is the sleep that ended on day D.
- A week runs Monday to Sunday.
- All days are the phone's own calendar days.

## 3. The check-in

One question per screen, in this order. The words and the answers are the ones in the owner's video of
26 December 2026, and are not changed without the owner. Steps 4 and 5 appear only after "Yes" in step 3.

| # | Question | Answer | Default goal |
|---|---|---|---|
| 1 | How many hours did you sleep last night? | 0 to 14 h, steps of 15 min | 8 h |
| 2 | How many steps did you walk today? | 0 to 40,000, steps of 50 | 12,000 |
| 3 | Did you exercise today? | Yes; No, missed it; Took a rest day | 4 days a week |
| 4 | Which type of exercise? | Strength, Endurance, Hybrid | |
| 5 | How intense was it? | Light, Moderate, High | |
| 6 | For how long did you experience hunger today? | Was not hungry at all, 1-2 hours, 3-4 hours, Hungry most of the time | |
| 7 | How many protein servings did you have today? | 0 to 8, steps of 0.5 | 3.5 |
| 8 | How many fiber servings did you have today? | 0 to 8, steps of 0.5 | 3 |
| 9 | How many starch servings did you have today? | 0 to 8, steps of 0.5 | 3.5 |
| 10 | How many fun food servings did you have today? | 0 to 8, steps of 0.5 | 1 |
| 11 | How many milk/yogurt servings did you have today? | 0 to 8, steps of 0.5 | 1 |
| 12 | How much water did you drink today? | 0 to 8 litres, steps of 0.25 | 2 |

- Everyone sets these goals during the first setup, starting from the ones above.
- Steps and sleep are filled in when the watch has sent them, and can be changed by hand.
- Questions 3 and 4 are filled in when the watch recorded a workout that day, and can be changed by hand. Without a
  workout question 3 stays open, because the watch may not have been worn. Question 5 is always asked.
- Questions 7 to 12 are filled in with what was added in Meals that day, and can be changed by hand. An answer
  that came from the meals keeps following them, so a dinner added after the check-in still counts. An answer set
  by hand stays, until the person hands it back to the meals.
- Food questions link to the matching page of the food guide.
- A half-finished check-in is kept on the phone and picked up again.
- If there is no internet the check-in is kept on the phone and sent later.

## 4. Scoring

Every answer about food gets one of three levels.

| Answer | On target | Close | Off target |
|---|---|---|---|
| Hunger | 1-2 or 3-4 hours | Was not hungry at all | Hungry most of the time |
| Protein | goal to goal + 1.5 | up to 1 below, or more than 1.5 above | more than 1 below |
| Fiber | goal or more | up to 1 below | more than 1 below |
| Starch | goal - 0.5 to goal | goal - 1.5 to goal + 1 | anything else |
| Fun foods | goal or less | up to 0.5 above | more than 0.5 above |
| Milk or curd | goal or less | up to 0.5 above | more than 0.5 above |
| Water | goal or more | up to 0.5 litre below | more than 0.5 litre below |

**Food points**, out of 100:

| | Protein | Fiber | Starch | Hunger | Fun foods | Milk | Water |
|---|---|---|---|---|---|---|---|
| On target | 20 | 20 | 15 | 15 | 10 | 10 | 10 |
| Close | 12 | 12 | 9 | 9 | 6 | 6 | 6 |

The default food goal is 62 points a day.

**Stars**, up to four a day:

- Sleep: within one hour of the goal, or more.
- Steps: at least 95% of the goal, so nobody loses a star over 50 steps.
- Exercise: done, or a rest day the week has room for (7 minus the weekly goal).
- Food: the points goal is reached.

**Day score**, out of 100: the average of sleep (share of goal), steps (share of goal), exercise
(done or a planned rest day is 100) and food points.

The goals in force are stored with each check-in, so changing a goal never rewrites the past.

## 5. Screens

**Home.** Greeting, total stars, weigh-in card when the last one is 7 or more days old, one live tile
for each pillar with today's number and its last seven days (yesterday never stands in for today, and
steps go up while someone walks, and exercise names a workout as soon as the watch has it), the check-in button with when it closes or opens, the week
with arrows and swiping to earlier weeks, each day's status (tap for that day's answers), the four
daily goals, weekly effort for sleep, steps, exercise and food, and update weight. Pulling down
refreshes. A bar at the bottom leads to Home, Meals, Food, Stats and Profile.

**Meals.** Breakfast, lunch, dinner and up to 12 meals of one's own with a name, each added after it was
eaten, in half servings of protein, fiber, starch, fun foods and milk or curd. They add up by themselves next
to the goals. Water is one count for the whole day, in glasses of 250 ml. Meals can be added, changed and taken
away for today, and for yesterday until its check-in closes at 18:00.

**Food guide.** Fiber, protein, starch, milk or curd, fun foods, water, other drinks, and a sample
day that adds up exactly to the default goals.

**Stats.** *Effort*: week picker, day score, and one bar chart for every check-in question with
its target as a dashed line, average and stars, plus an 8 week view of weekly averages. Below exercise stands what the
watch recorded: each kind of workout, how often and how long. *Progress*: weight from
start to next milestone, the BMI scale with its five ranges and what they mean, weigh-ins as bars, badges.

**Profile.** Name, height, goals, reminders, watch connection, help, sign out, app version.

**Design.** Panes of glass on a black background, chosen by the owner on
26 December 2026, the fonts of the owner's other app (Geist and Geist Mono), and one colour for each
of the four pillars. Every tile on Home is a small live chart. Each person sees only their own results.
Colours and type are documented in [`docs/design.md`](docs/design.md), every motion in
[`docs/motion.md`](docs/motion.md).

| Pillar | Colour |
|---|---|
| Steps, and every main action | Mint |
| Sleep | Blue |
| Exercise | Pink |
| Food | Yellow |

## 6. Weight

- 30 to 200 kg, steps of 0.1. One entry a day; a second one that day replaces the first.
- The next milestone is the next 5% of the starting weight on the way to the goal weight, or the
  goal itself if that is nearer. With no goal weight there is no milestone. Without a starting weight
  from the first setup, the first weigh-in counts as one.
- BMI is shown as a number only, and only when height is known.

## 7. Badges

First check-in, 7 days in a row, 30 days in a row, Perfect day (four stars), Full plate (100 food
points), Well rested (sleep star on 5 days of a week), Week of walking (weekly step goal reached),
100 stars.

## 8. Reminders

Scheduled on the phone, so they work offline. Tapping one opens the right screen.

| Reminder | Default | On by default |
|---|---|---|
| Today's check-in | 20:30 every day | Yes |
| Last call for yesterday's check-in | 16:00, only if it is still open | Yes |
| Weekly weigh-in | Sunday 07:30 | Yes |
| Evening walk | 18:00 | No |
| Drink water | 11:00, 14:00 and 17:00 | No |
| Bedtime | 22:00 | No |

A check-in reminder is cancelled as soon as that check-in is saved.

## 9. Steps, sleep and workouts from the watch

- Samsung Health and OHealth write to Android's Health Connect. SBM reads steps, sleep and
  workouts from there, and nothing else. It never writes.
- On every opening, and when a check-in starts, SBM reads the last 30 days and stores one row per
  day.
- Steps are Health Connect's own daily total, which already removes double counting.
- Sleep for a day is every session that ended that day, overlaps merged.
- An answer that came from the watch keeps following the watch, so steps walked after the evening
  check-in still count. An answer typed by hand stays as typed.
- Weekly totals and trends also use watch numbers from days without a check-in. Stars do not.
- A workout is what was recorded as exercise on the watch: its kind, such as a run, and its minutes. It belongs to
  the day it was started on. A walk is never exercise, since it is already in the steps.
- Of workouts that share time only one counts: the one that says what it was, then the longest.
- The kind settles the type of exercise where it can: a run is Endurance, weights are Strength, both on one day are
  Hybrid. For yoga and the like the type is asked.
- A day without a check-in counts as an exercise day of its week when the watch recorded a workout. It earns no star.
  With a check-in only the answer counts.
- Workouts fill in the check-in while it is being answered. A saved answer about exercise does not change by itself.

## 10. Accounts

- A new account needs a first name, an email and a password. There is no code to type.
- There is room for 6 accounts, a number the owner can change. SBM is for two people, and this keeps
  strangers who find the address from filling the database. Nobody sees another person's days.
- Email and password, then signed in for good on that phone. A phone that was not used for half a year
  signs in again.
- After ten wrong passwords in a quarter of an hour there is a pause.
- What was entered without internet is never lost by signing in again as the same person.

## 11. Data

| Table | One row per | Holds |
|---|---|---|
| `profiles` | person | name, height, start and goal weight, reminders |
| `targets` | person | the goals |
| `checkins` | person and day | answers, where steps and sleep came from, which answers follow the meals, goals that day |
| `meals` | person, day and meal | servings of each food. The water of the day is a row of its own |
| `health_days` | person and day | steps, sleep and workouts read from the watch |
| `weights` | person and day | kilograms |

Accounts, the keys of signed-in phones and the number of places are in a part of the database that only
the server can read.

A person can read and write only their own rows. Scores are never stored; they are worked out from
the answers.

## 12. Later

Google sign-in, a shared view for both people, reading steps while the app is closed, languages
other than English, a library of guides and recipes. Built on the workouts: how intense they were from the heart
rate, distance and pace, and a saved check-in that follows a later workout.

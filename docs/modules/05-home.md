# Module 5: Home

`/` answers three questions at a glance: how is today going, is there something to do, how is the week.

- **Header**: the date, the greeting, all stars so far, and the way to Profile.
- **Tiles**: steps, sleep, exercise and food, each a small live chart of the last seven days. The words and
  numbers are always today's. What is not known yet says "Nothing yet", and yesterday never stands in for
  it. Exercise and food arrive with today's check-in. In the Android app the steps go up while someone
  walks: today is read again every 10 seconds for as long as Home is on screen. A tick next to the goal of
  steps or sleep draws itself when today reaches it. Exercise names a workout of today as soon as the watch has it
  (module 16). Each opens its trend in Stats.
- **Check-in button**: start, continue a half finished one, or see the answers. Below it, how long the
  check-in is open or when the next one opens.
- **Week**: seven days with a dot for every star, back to the week the person joined. Swipe or use the
  arrows. Below it the daily goals and how far the week is with each of them.
- **A day** opens into everything that was logged: stars, values against goals, food levels, day score. A
  day without a check-in says so quietly and shows what the watch saw.
- **Weigh-in** (`/weigh-in`): one number, with a ruler in steps of 0.1 kg and the road to the goal weight.
  The tile for it sits at the top of Home once a week has gone by, and at the bottom otherwise.
- **Pull down** sends what is waiting and loads everything again.
- **Tab bar**: Home, Food, Stats, Profile.

Home wakes up only when the app is opened, or comes back after ten minutes. Coming from another page it
is simply there. The rules are in `src/domain/home.ts` and `weight.ts`.

## How the bigger motions are made

- **"Start check-in" grows** with the browser's own view transition (`src/app/grow.ts`, `app.css`). It gets
  the app's spring as a time and a curve. A browser without it changes the page at once.
- **Stars fly** from exactly where the finish left them: the finish hands their places to Home.
- **A day opens** by sharing its shape with the panel (`layoutId`). The panel is a real modal dialog, and
  lets go of the page as soon as it starts to shrink.
- **The dots of the day light up** with the stars: `landsAt()` in `StarCounter.tsx` says when each one is home.
- **Pages** know which side they come from through `src/app/way.ts`. `Arrive` slides them in, and nothing
  slides out, so a screen reader never finds two pages.
- **Weeks and pulling** follow the finger on motion values, so React does not draw anything meanwhile.

## Tests

`e2e/05-home.spec.ts`, 12 tests: the day at a glance, swiping weeks, a logged, an open and a missed day,
stars flying in, the first day, the weigh-in, pulling down with and without internet, loading, a first
start without internet, the tab bar, the side each page comes from, and large text without motion.

## Found by the tests and fixed

- The bars behind the header, there for pulling down, swallowed taps on the stars and on the profile.
- Without internet the first start showed the loading page for ever, and pulling down never ended. The
  data library waited in silence for a connection. Now both say what is wrong.
- The database client tried again three times on its own, seven seconds long, before the app heard of a
  problem. Trying again is now decided in one place.
- With the largest text the day's details could not be scrolled with a keyboard.

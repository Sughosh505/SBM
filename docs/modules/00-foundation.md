# Module 0: Foundation

The tools, the look, and the parts every screen is made of.

## The look

Glass on black, see [`design.md`](../design.md). All of it is in `src/styles/tokens.css`: colours, fonts, text sizes
in rem (so the phone's text size setting works), spacing in pixels, four corner sizes and one curve.
`src/styles/app.css` holds the few rules that are not a component: the glass, focus rings, the press feel,
figures, reduced motion. Names, jobs and contrast are in [`design.md`](../design.md), and how things
move is in [`motion.md`](../motion.md).

## Shared parts (`src/ui`)

| Part | What it does |
|---|---|
| `Flow` | One question per screen: progress on top, the answer in the middle, the way on at the bottom |
| `Ruler` | A tape to drag or flick. It coasts, snaps, clicks under the finger, and gives a little at both ends |
| `Stepper` | The ruler with minus and plus. Holding a button keeps going, faster and faster |
| `BigNumber` | The answer in large figures. Tap it to type |
| `Choices` | Large cards to pick one of |
| `DayBars` | Seven days as bars, with the goal as a dashed line |
| `Sheet` | Comes up from the bottom, can be dragged away |
| `CountUp` | A number that runs up |
| `Button`, `Field`, `Mark` | As they sound |

The ruler is drawn on a canvas, because a steps ruler has hundreds of marks. A real range input sits
inside it, so TalkBack and the keyboard work it like any slider.

## Data (`src/data`)

- Everything about one person is one query. A copy stays on the phone, so the app opens without
  internet.
- Every change goes into the outbox first, then to the database. Without internet it waits there,
  also when the app is closed, and is sent on the next chance. Only the last version of a day is sent.
- A change that the database refuses is dropped, the true data is loaded again, and the screen that
  sent it is told.
- Who uses the phone is remembered apart from the session. A session that cannot be renewed without
  internet does not look like being signed out.

## Tests

- `npm run test:e2e` builds the app and runs the browser tests in Chrome at phone size, in India
  time, against the test database. Every screen is also checked for accessibility rules, for
  anything wider than the screen, and with the largest text on a 360 px phone. A test fails when
  anything is written to the console as an error.
- `node e2e/mcp.mjs 03` walks through a module with the Playwright MCP server. It finds things only by
  the name that a screen reader would say.

## Found by the tests and fixed

- Flicking the ruler did nothing: Motion skips a throw whose start and end are the same number.
- Holding still and then lifting the finger threw the ruler anyway.

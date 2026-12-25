# Module 0: Foundation

The tools, the look, and the parts every screen is made of.

## The look

Graphite, `design/canvas-5.png`. All of it is in `src/styles/tokens.css`: page, tile and text
colours, one colour for each pillar, text sizes in rem (so the phone's text size setting works),
spacing in pixels, four corner sizes and one curve. `src/styles/app.css` holds the few rules that
are not a component: focus rings, the press feel, reduced motion.

Pillar colours were checked against `#15181d` for colour blindness and contrast. Every pair stays
apart and every colour passes 3:1. All four are lighter than the usual advice for dark charts. They
were kept because the design was chosen with them, and no colour ever carries meaning alone: every
tile and chart has its name next to it.

## Shared parts (`src/ui`)

| Part | What it does |
|---|---|
| `Flow` | One question per screen: progress on top, the answer in the middle, the way on at the bottom |
| `Ruler` | A tape to drag or flick. It coasts, snaps, clicks under the finger, and gives a little at both ends |
| `Stepper` | The ruler with minus and plus. Holding a button keeps going, faster and faster |
| `BigNumber` | The answer in large figures. Tap it to type |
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
  time, against the local Supabase. Every screen is also checked for accessibility rules, for
  anything wider than the screen, and with the largest text on a 360 px phone. A test fails when
  anything is written to the console as an error.
- `node e2e/mcp.mjs 03` walks through a module with the Playwright MCP server. It finds things only by
  the name that a screen reader would say.

## Found by the tests and fixed

- Flicking the ruler did nothing: Motion skips a throw whose start and end are the same number.
- Holding still and then lifting the finger threw the ruler anyway.

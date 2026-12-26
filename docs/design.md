# Colours and type

The look is **glass on black**, picked by the owner on 26 December 2026 after 28 gradients, 6 layouts and 36
backgrounds. Its words and its four pillars come from Graphite, `design/canvas-5.png`. This document
is built the way the owner's other app documents its palette: a name, a value and one job for every colour, the
contrast measured, and a test that guards all of it.

**No colour or font is invented.** Everything lives in one file, `src/styles/tokens.css`. A new colour
needs the owner's yes and a row here first. `src/styles/tokens.test.ts` fails when that file and this
document differ, when a colour is written anywhere else in the code, or when a third font or a fourth
weight appears.

Words and pillars are read off the canvas. The four grounds belong to the glass, and Coral, which the canvas
did not need, is what the owner's other app already uses for the same thing.

## 1. Decisions by the owner, 26 December 2026

1. The design is glass on a black background, with one colour for each of the four pillars.
2. The fonts are those of the owner's other app, Geist and Geist Mono.
3. Colours are documented the way they are there, and none are added on the way.

## 2. Palette

| Name | Hex | Token | Job |
|---|---|---|---|
| Black | `#000000` | `page` | Behind everything, the system bars, words on the light button |
| Smoke | `#161719` | `tile` | Glass on black as one flat colour, to mix and measure with |
| Frost | `#2a2c30` | `raised` | What sits on glass: a chosen day, a reminder, an earned badge |
| Steel | `#33363b` | `line` | Hairlines and empty tracks. Decoration only |
| Pewter | `#7d8693` | `edge` | Borders of fields, icons of the tabs that are not open |
| Chalk | `#f2f4f7` | `text` | Headings, answers, numbers, the light button |
| Silver | `#c3cad4` | `soft` | Sentences |
| Ash | `#98a1ae` | `quiet` | Units, dates, axis labels |
| Mint | `#46f0ae` | `steps` | Steps, and every main action |
| Sky | `#69c3ff` | `sleep` | Sleep |
| Rose | `#ff7f98` | `exercise` | Exercise |
| Amber | `#ffc658` | `food` | Food |
| Pine | `#062418` | `steps-ink` | Words and icons on Mint |
| Coral | `#f07a7a` | `fault` | Something failed. Also the end of the BMI scale |

**Derived.** `steps-dim`, `sleep-dim`, `exercise-dim` and `food-dim` are the pillar at 60% over Smoke, worked
out by the browser. They mark days gone by next to the bright one. 60% is the lowest round step at which
all four pass 3:1 on both Black and Smoke. In Stats they also mark a bar that did not reach its target.

**The BMI scale**, asked for by the owner with a picture in blue, green, yellow, orange and red, uses Sky, Mint,
Amber, `warm` and Coral. `warm` is halfway between Amber and Coral, worked out by the browser. Only this scale uses
them that way, and each range has its name and numbers on it. Words on it are Black, at 5.5 or better.

### Glass

Every surface is the `glass` utility in `src/styles/app.css`. Its strengths are in `tokens.css`.

- **`glass`**: a pane that catches light at its top left corner and along its rim. For tiles, cards, fields
  and quiet buttons.
- **`glass-over`**: the same pane over moving content, which shows through out of focus. Only for the tab
  bar, sheets and the day panel, because blurring costs a phone work.
- **`glow-sleep`, `glow-steps`, `glow-exercise`, `glow-food`**: the pillar's own light inside its pane, from
  the bottom right. Only on a tile or chart about that one pillar.

The page itself stays black: no picture and no gradient behind the glass.

## 3. Contrast

Measured with the WCAG 2.2 formula. Words need 4.5, marks need 3. The test also measures the brightest
corner of a pane, all four glows, and floating glass with the light button under it.

| | on Black | on Smoke | on Frost |
|---|---|---|---|
| Chalk | 19.06 | 16.28 | 12.69 |
| Silver | 12.72 | 10.86 | 8.47 |
| Ash | 8.04 | 6.87 | 5.36 |
| Coral | 7.77 | 6.64 | 5.18 |
| Pewter | 5.70 | 4.87 | 3.80 |
| Mint | 14.34 | 12.25 | 9.55 |
| Sky | 10.85 | 9.27 | 7.23 |
| Rose | 8.74 | 7.47 | 5.82 |
| Amber | 13.47 | 11.51 | 8.97 |

Pine on Mint is 11.26. Black on Chalk is 19.06.

The four pillars were also checked against colour blindness: every pair stays apart. They are lighter
than the usual advice for charts on a dark ground, and were kept because the design was chosen with them.

## 4. Type

| Font | Token | For |
|---|---|---|
| Geist | `font-sans` | Words: headings, sentences, buttons, answers in words |
| Geist Mono | `font-mono`, and `figure` for large ones | Numbers read as data: the answer, scores, chart and ruler labels |

- A list that mixes words and numbers stays in Geist, so its rows look alike.
- Weights are 400, 500 and 600. Nothing bolder.
- Both are free fonts (Open Font License) and are packed into the app, so nothing is fetched.
- Sizes are in rem and follow the phone's text size setting. Body text is 17 px, the smallest is 13 px.

## 5. Rules

- A pillar's colour marks its bars, stars and icons. It is never used for words.
- Colour never carries meaning alone: every tile, bar and star has its name next to it.
- Mint is the only colour of a main action. One per screen.
- No gradients from purple to blue, no tracked capitals, no pane of glass inside another.

## 6. Adding or changing something

1. Ask the owner. Show it on a real screen.
2. Change `src/styles/tokens.css` and the table above in the same commit.
3. Run `npm run check`. The test tells you what does not match or cannot be read.

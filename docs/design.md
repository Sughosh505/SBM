# Colours and type

The look is **Graphite**, `design/canvas-5.png`, picked by the owner on 26 December 2026. This document
is built the way the owner's other app documents its palette: a name, a value and one job for every colour, the
contrast measured, and a test that guards all of it.

**No colour or font is invented.** Everything lives in one file, `src/styles/tokens.css`. A new colour
needs the owner's yes and a row here first. `src/styles/tokens.test.ts` fails when that file and this
document differ, when a colour is written anywhere else in the code, or when a third font or a fourth
weight appears.

Every colour below is read off the canvas. The one exception is Coral, which the canvas did not need and
which the owner's other app already uses for the same thing.

## 1. Decisions by the owner, 26 December 2026

1. The design is Graphite: near black, quiet dark tiles, one colour for each of the four pillars.
2. The fonts are those of the owner's other app, Geist and Geist Mono.
3. Colours are documented the way they are there, and none are added on the way.

## 2. Palette

| Name | Hex | Token | Job |
|---|---|---|---|
| Graphite | `#0b0d10` | `page` | Behind everything, the system bars, words on the light button |
| Coal | `#15181d` | `tile` | Tiles, cards, fields, sheets |
| Iron | `#23272e` | `raised` | What sits on a tile: the avatar, a chosen day, a tooltip |
| Steel | `#2a2f37` | `line` | Hairlines and empty tracks. Decoration only |
| Pewter | `#7d8693` | `edge` | Borders of fields, icons of the tabs that are not open |
| Chalk | `#f2f4f7` | `text` | Headings, answers, numbers, the light button |
| Silver | `#c3cad4` | `soft` | Sentences |
| Ash | `#98a1ae` | `quiet` | Units, dates, axis labels |
| Mint | `#46f0ae` | `steps` | Steps, and every main action |
| Sky | `#69c3ff` | `sleep` | Sleep |
| Rose | `#ff7f98` | `exercise` | Exercise |
| Amber | `#ffc658` | `food` | Food |
| Pine | `#062418` | `steps-ink` | Words and icons on Mint |
| Coral | `#f07a7a` | `fault` | Something failed, and nothing else |

**Derived.** `steps-dim`, `sleep-dim`, `exercise-dim` and `food-dim` are the pillar at 60% over Coal, worked
out by the browser. They mark days gone by next to the bright one. 60% is the lowest round step at which
all four pass 3:1 on both Graphite and Coal (at 50% Rose stops at 2.77).

## 3. Contrast

Measured with the WCAG 2.2 formula. Words need 4.5, marks need 3.

| | on Graphite | on Coal | on Iron |
|---|---|---|---|
| Chalk | 17.66 | 16.15 | 13.60 |
| Silver | 11.78 | 10.78 | 9.08 |
| Ash | 7.45 | 6.82 | 5.74 |
| Coral | 7.20 | 6.58 | 5.55 |
| Pewter | 5.28 | 4.83 | 4.07 |
| Mint | 13.28 | 12.15 | 10.23 |
| Sky | 10.05 | 9.19 | 7.74 |
| Rose | 8.10 | 7.41 | 6.24 |
| Amber | 12.48 | 11.41 | 9.61 |

Pine on Mint is 11.26. Graphite on Chalk is 17.66.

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
- No gradients from purple to blue, no tracked capitals, no card inside a card.

## 6. Adding or changing something

1. Ask the owner. Show it on a real screen.
2. Change `src/styles/tokens.css` and the table above in the same commit.
3. Run `npm run check`. The test tells you what does not match or cannot be read.

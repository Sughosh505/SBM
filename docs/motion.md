# Motion

Every motion in the app has a number. `npm run motions` opens a page where each one can be tried by hand
(`design/motion/`). It shows the real part from `src/` once that part exists, and a prototype until then.

## How things move

- A motion says something: where a thing came from, what changed, or that a goal was reached. Nothing
  moves for decoration alone, and nothing loops while a person reads.
- What follows a finger follows it exactly, and leaves with the speed of the finger.
- Springs move things. Fades and dashes use one curve, `--ease-out`.
- Only position, scale, turn and opacity are animated, so it stays smooth on an old phone.
- Nobody waits: a tap counts while something is still moving.
- With "Remove animations" switched on in Android, everything simply appears.

| Spring | Stiffness, damping | For |
|---|---|---|
| Move | 380, 34 | Tiles, bars, sheets, things that change place |
| Snap | 480, 40 | What a finger just chose: tabs, choices, weeks |
| Pop | 420, 16 | Stars, ticks, small things that appear |

## The list

| # | Motion | Where | State |
|---|---|---|---|
| 1 | Tiles arrive one after the other, bars grow, the exercise line draws itself, numbers run up | Home | planned |
| 2 | The white circle glides to the tab, its icon fills in, the page slides the same way | Tab bar | planned |
| 3 | Buttons give under the finger. Saving says so, then a tick draws itself | Everywhere | press works, tick planned |
| 4 | The four bars of the mark breathe while data loads, and the page appears in the same places | Everywhere | planned |
| 5 | Pulling down stretches the four bars, they bounce while the watch is read, digits roll | Home | planned |
| 6 | The week follows the finger and snaps | Home | planned |
| 7 | A day grows into everything that was logged | Home | planned |
| 8 | "Start check-in" grows into the first question | Home to check-in | planned |
| 9 | New stars fly into the counter, which ticks up | Check-in to Home | planned |
| 10 | Questions slide in from the right, back from the left, dashes fill | Check-in | works |
| 11 | The ruler glides and snaps with a soft tick, number and bar follow | Check-in, setup | works |
| 12 | Passing the goal lights the line, pops a star and gives a firm tap | Check-in | planned |
| 13 | The fill slides from one answer to the other and the tick pops in | Check-in | works |
| 14 | The help sheet springs up and can be dragged away | Check-in, food | works |
| 15 | The day fills four bars, stars drop, the score runs up, four stars bring confetti | Finish | works |
| 16 | A line draws itself once, when first reached | Stats | planned |
| 17 | A finger along the line reads any day, the number rolls with it | Stats | planned |
| 18 | The line bends from one week into the next | Stats | planned |
| 19 | The marker travels from the starting weight to today, milestones light up | Stats, weigh-in | planned |
| 20 | A new badge flips over, its ring closes, a shine crosses it | Stats | planned |
| 21 | A food group unfolds and the ones below make room | Food guide | planned |
| 22 | The switch slides and the bell swings | Reminders | planned |
| 23 | An example of the reminder drops in | Reminders | planned |
| 24 | The ring turns while the watch is read, closes into a tick, digits roll | Watch | planned |

The owner agreed to these 24 on 26 December 2026. Offered and still open: a glass that fills on the water
question (25), and a moon that rises on the sleep question (26).

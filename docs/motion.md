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
| Fill | 120, 20 | Large areas that fill up: the finish, the moon |

Two things have a spring of their own, because they imitate something real: the ruler when a finger lets
go of it, and the water in the glass.

## The list

| # | Motion | Where | State |
|---|---|---|---|
| 1 | Tiles arrive one after the other, bars grow, the exercise line draws itself, numbers run up | Home | works |
| 2 | The white circle glides to the tab, its icon fills in, the page slides the same way | Tab bar. The white pill also in the switches of Stats | works |
| 3 | Buttons give under the finger. Saving says so, then a tick draws itself | Everywhere | works |
| 4 | The four bars of the mark breathe while data loads, and the page appears in the same places | Everywhere | works |
| 5 | Pulling down stretches the four bars, they bounce while the watch is read, digits roll | Home | works |
| 6 | The week follows the finger and snaps | Home | works |
| 7 | A day grows into everything that was logged | Home | works |
| 8 | "Start check-in" grows into the first question | Home to check-in | works |
| 9 | New stars fly into the counter, which ticks up | Check-in to Home | works |
| 10 | Questions slide in from the right, back from the left, dashes fill | Check-in | works |
| 11 | The ruler glides and snaps with a soft tick, number and bar follow | Check-in, setup | works |
| 12 | Passing the goal lights the line, pops a star and gives a firm tap. For food a tick, since single foods earn no star | Check-in | works |
| 13 | The fill slides from one answer to the other and the tick pops in | Check-in | works |
| 14 | A sheet springs up and can be dragged away | Check-in, profile, goals | works |
| 15 | The day fills four bars, stars drop, the score runs up, four stars bring confetti | Finish | works |
| 16 | The bars of a chart grow once, one after the other, when it is first reached | Stats | works |
| 17 | A finger along the bars reads any day, the number rolls with it | Stats | works |
| 18 | The bars grow or shrink from one week into the next, and the line of the target moves along | Stats | works |
| 19 | The marker travels from the starting weight to today, milestones light up | Stats, weigh-in | works |
| 20 | A new badge flips over, its ring closes, a shine crosses it | Stats | works |
| 21 | A row unfolds and the ones below make room | Food guide, help | works |
| 22 | The switch slides and the bell swings | Reminders | works |
| 23 | An example of the reminder drops in | Reminders | works |
| 24 | The ring turns while the watch is read, closes into a tick, digits roll | Watch | works |
| 25 | A glass fills with the water of the day and is full at the goal. It sloshes, then comes to rest | Check-in, water | works |
| 26 | The moon climbs behind the bars with every hour slept, and the stars come out | Check-in, sleep | works |
| 27 | The needle swings from the left end of the BMI scale to its place, once | Stats | works |

The owner agreed to the first 26 on 26 December 2026, and asked the same day for bars in place of lines (16 to
18) and for the BMI scale (27).

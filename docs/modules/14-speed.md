# Module 14: Speed, and more motion

The owner asked on 28 December 2026 whether SBM can be a hundred times faster, and for more motion that
helps. It was measured first, then changed where the time went.

## What was measured

The built app in Chrome with a processor slowed down six times, a year of check-ins, and a pretend phone. Old
and new took turns, and these are the middle values. They are for comparing, a real phone has its own.

| What | Before | After |
|---|---|---|
| Sent and received for one step update while walking, every 10 seconds | 151,139 bytes | 87 bytes |
| Work of the app for one step update | 322 ms | 89 ms |
| From the tap on Stats to the white circle leaving | about 450 ms | about 90 ms |
| Work of the app for switching to 8 weeks | 250 ms | 91 ms |
| Work of the app for Progress, with the marker on its road | 723 ms | 354 ms |
| Work of the app for dragging the ruler | 658 ms | 542 ms |
| From opening to Home on screen | 998 ms | 885 ms |

Opening a tab takes about as long as before, within what differs from run to run. So nothing is a hundred
times faster to look at. Only what goes over the network while someone walks shrank by more than that.

## What changed

- **Steps are sent alone.** Every new number used to load all days again. Now that only happens when the save
  cut off a load. A test counts what is sent.
- **The history is worked out once** for each change of the days. How many changes wait has its own
  context (`useWaiting`), so sending does not draw Home again. A day is scored with its own week and not
  searched for among all days.
- **The browser plays the springs** of bars, digits, pills and pages (`slide`, `rise`, `arrive` and `digits` in
  `app.css`). The curves in `tokens.css` are the springs of `springs.ts`, and a test compares them. What a finger
  holds on to still uses Motion.
- **The white pill is one element that moves**, and no longer measures the whole page to find its way.
- **A digit is one piece of text** with ten lines, where it was eleven elements.
- **The ruler, the road and the night sky** draw only what changed.
- **The minute** stays the same object until it is over, so charts are not worked out again three times a minute.

## What was left alone, and why

- Splitting the code into parts: all of it is read in about a tenth of the start, and a part that is not on the
  phone yet would not open without internet.
- The days of the week row still measure themselves, because a day grows into its details.

The motions are numbers 28 to 33 in [`motion.md`](../motion.md).

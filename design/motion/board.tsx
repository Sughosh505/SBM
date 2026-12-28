import { ArrowClockwiseIcon } from '@phosphor-icons/react';
import { clsx } from 'clsx';
import { MotionConfig, useInView } from 'motion/react';
import { Fragment, useRef, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import './board.css';
import * as D from './demos';
import * as M from './more';

interface Motion {
  name: string;
  how: string;
  show: ReactNode;
  /** Works in the app today. The others are planned. */
  built?: boolean;
  /** Said instead of "Planned". */
  state?: string;
  /** Plays by itself, so it can be played again. */
  plays?: boolean;
}

const SECTIONS: { name: string; motions: Motion[] }[] = [
  {
    name: 'Everywhere',
    motions: [
      { name: 'Home wakes up', plays: true, show: <D.HomeWakes />, how: 'Opening the app: the tiles arrive one after the other, the bars grow, the exercise line draws itself like a heartbeat and the numbers run up to today.' },
      { name: 'Tab bar', show: <D.Tabs />, how: 'The white circle glides to the tab you tap and its icon fills in. The page slides a little the same way.' },
      { name: 'Buttons', state: 'The press works now, the tick is planned', show: <D.Saving />, how: 'Every button gives under your finger and springs back. While it saves it says so, then a tick draws itself.' },
      { name: 'Loading', plays: true, show: <D.Loading />, how: 'The four bars of the SBM sign breathe while your data loads. The page then appears in the same places, so nothing jumps.' },
      { name: 'Pull down to refresh', show: <D.Pull />, how: 'The four bars stretch with your finger. Let go and they bounce while the watch is read, then the steps roll to the new number.' },
    ],
  },
  {
    name: 'Home',
    motions: [
      { name: 'Swipe through weeks', show: <D.Weeks />, how: 'The week follows your finger and snaps into place. A quick flick is enough. The arrows do the same.' },
      { name: 'A day opens up', show: <D.DayOpens />, how: 'The day you tap grows into everything you logged. Tap again and it goes back to its place.' },
      { name: 'Start check-in', show: <D.Grow />, how: 'The button grows until it is the first question. Closing it shrinks it back into the button.' },
      { name: 'Stars fly home', plays: true, show: <D.StarsFly />, how: 'After a check-in the new stars fly into the counter at the top, and it ticks up with each one.' },
    ],
  },
  {
    name: 'Daily check-in',
    motions: [
      { name: 'Question to question', built: true, show: <D.Questions />, how: 'The next question slides in from the right. Going back slides the other way. The dashes on top fill up.' },
      { name: 'The ruler', built: true, show: <D.Walk />, how: 'Drag it or flick it: it glides and snaps, and the phone ticks softly at each step. The number and today\'s bar follow your finger. Hold plus or minus to go faster.' },
      { name: 'Reaching a goal', plays: true, show: <D.GoalHit />, how: 'The moment your bar passes the dashed line, the line lights up, a star pops and the phone gives a firm tap.' },
      { name: 'Picking an answer', built: true, show: <D.Pick />, how: 'The green fill slides from one card to the other and the tick pops in.' },
      { name: 'Help sheet', built: true, show: <D.Help />, how: 'Springs up from the bottom. Drag it down, tap outside it or press back to close it.' },
      { name: 'The finish', built: true, plays: true, show: <D.Finish />, how: 'Your day fills the four bars, a star drops on each goal you reached and the score runs up. Four stars bring confetti.' },
    ],
  },
  {
    name: 'Stats',
    motions: [
      { name: 'The line draws itself', built: true, plays: true, show: <D.Line />, how: 'From Monday to today, then the last dot pops in. Each chart does it once, when you first reach it.' },
      { name: 'Slide over a chart', built: true, show: <D.Line scrub />, how: 'Move your finger along the line to read any day. The dot jumps from day to day and the number rolls with it.' },
      { name: 'Change the week', built: true, show: <D.Line arrows />, how: 'The line bends from one week\'s shape into the next, so you see what went up and what went down.' },
      { name: 'Road to your goal weight', built: true, plays: true, show: <D.Road />, how: 'The marker travels from your start to today. Each milestone it passes lights up.' },
      { name: 'A new badge', built: true, plays: true, show: <D.Badge />, how: 'It flips over, the ring closes in the four colours and a shine runs across it.' },
    ],
  },
  {
    name: 'Food, reminders and watch',
    motions: [
      { name: 'Food list', show: <D.FoodList />, how: 'A group unfolds and the ones below make room. The arrow turns.' },
      { name: 'Reminder on', plays: true, show: <D.Reminder />, how: 'The switch slides over and the bell swings.' },
      { name: 'Reminder example', show: <D.Preview />, how: 'Pick a time and an example drops in, with the words that will really arrive.' },
      { name: 'Numbers from the watch', plays: true, show: <D.WatchReads />, how: 'The ring turns while the watch is read and closes into a tick. Each digit rolls to its new value.' },
    ],
  },
  {
    name: 'Two ideas, not planned yet',
    motions: [
      { name: 'A glass that fills', state: 'Say yes and I add it', show: <D.Glass />, how: 'The water question could show a glass. It fills and sloshes as you move the ruler.' },
      { name: 'A moon that rises', state: 'Say yes and I add it', show: <D.Night />, how: 'The sleep question could show the night. The moon climbs with every hour you slept.' },
    ],
  },
  {
    name: 'Added since',
    motions: [
      { name: 'Your place on the BMI scale', built: true, plays: true, show: <M.Bmi />, how: 'The needle swings from the left end to your place, once.' },
      { name: 'A page opens', built: true, show: <M.PageOpens />, how: 'Goals, reminders, watch, help and the weigh-in come in from the right. The page under them comes back from the left.' },
      { name: 'Effort and Progress', built: true, show: <M.Views />, how: 'The page slides in the way the white pill went.' },
      { name: 'The name of the week', built: true, show: <M.WeekName />, how: 'An earlier week comes in from the left, a later one from the right, the way time runs.' },
      { name: 'Goal reached on Home', built: true, show: <M.GoalOnHome />, how: 'A tick draws itself next to the goal the moment today reaches it, and stays there.' },
      { name: 'The day lights up', built: true, plays: true, show: <M.DotsLight />, how: 'After a check-in the dots of that day light up one by one, each as its star lands in the counter.' },
      { name: 'A changed answer', built: true, show: <M.AnswerLights />, how: 'Back in the list, the answer you changed is in sight and lights up once.' },
    ],
  },
];

const all = SECTIONS.flatMap((s) => s.motions);

function Demo({ m, tall = false }: { m: Motion; tall?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.35 });
  const [run, setRun] = useState(0);
  return (
    <article ref={ref} className="flex flex-col">
      <div className={clsx('relative overflow-hidden rounded-sheet border border-line bg-page', tall ? 'h-[38.5rem]' : 'h-[22.5rem]')}>
        {seen && <Fragment key={run}>{m.show}</Fragment>}
      </div>
      <div className="mt-3 flex min-h-12 items-center justify-between gap-3">
        <h3 className="text-lg font-semibold tracking-tight">
          <span className="mr-2 font-mono text-quiet">{all.indexOf(m) + 1}</span>
          {m.name}
        </h3>
        {m.plays && (
          <button type="button" onClick={() => setRun(run + 1)} aria-label={`Play ${m.name} again`} className="press flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-tile px-4 text-sm font-medium">
            <ArrowClockwiseIcon weight="bold" /> Play
          </button>
        )}
      </div>
      <p className="mt-1 text-soft">{m.how}</p>
      <p className="mt-2 flex items-center gap-2 text-sm text-quiet">
        <span className={clsx('size-2 rounded-full', m.built ? 'bg-steps' : 'bg-edge')} />
        {m.state ?? (m.built ? 'Working in the app now' : 'Planned')}
      </p>
    </article>
  );
}

function Board() {
  const [first, ...rest] = SECTIONS;
  const [home, ...others] = first!.motions;
  const grid = 'grid gap-x-6 gap-y-12 sm:grid-cols-2 xl:grid-cols-3';
  return (
    <MotionConfig reducedMotion="user">
      <main className="mx-auto max-w-6xl px-4 pt-10 pb-20 sm:px-6">
        <section className="grid items-center gap-x-10 gap-y-8 sm:grid-cols-2">
          <div>
            <h1 className="text-4xl leading-tight font-semibold tracking-tight">Every motion in SBM</h1>
            <p className="mt-4 max-w-md text-lg text-soft">Tap, drag or hold each one. To change one, tell me its number. To add one, describe it.</p>
            <nav className="mt-6 flex flex-wrap gap-2" aria-label="Parts">
              {SECTIONS.map((s, i) => (
                <a key={s.name} href={`#part-${i}`} className="press flex min-h-11 items-center rounded-full bg-tile px-4 text-sm font-medium">{s.name}</a>
              ))}
            </nav>
          </div>
          <div className="mx-auto w-full max-w-sm"><Demo m={home!} tall /></div>
        </section>
        <h2 id="part-0" className="mt-16 mb-6 text-2xl font-semibold tracking-tight">{first!.name}</h2>
        <div className={grid}>{others.map((m) => <Demo key={m.name} m={m} />)}</div>
        {rest.map((s, i) => (
          <section key={s.name}>
            <h2 id={`part-${i + 1}`} className="mt-16 mb-6 text-2xl font-semibold tracking-tight">{s.name}</h2>
            <div className={grid}>{s.motions.map((m) => <Demo key={m.name} m={m} />)}</div>
          </section>
        ))}
        <p className="mt-16 max-w-xl border-t border-line pt-6 text-soft">
          Nothing here makes you wait: a tap works even while something is still moving. If "Remove animations" is switched on in Android, everything simply appears.
        </p>
      </main>
    </MotionConfig>
  );
}

createRoot(document.getElementById('root')!).render(<Board />);

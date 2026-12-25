import {
  ArrowRightIcon, BellIcon, BowlFoodIcon, CaretDownIcon, CaretLeftIcon, CaretRightIcon, ChartBarIcon, HouseIcon,
  MoonIcon, StarIcon, UserIcon, WatchIcon, XIcon,
} from '@phosphor-icons/react';
import { clsx } from 'clsx';
import { animate, AnimatePresence, motion, useMotionValue, useTransform, type MotionValue } from 'motion/react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { addDays } from '@/domain/day';
import { guide } from '@/domain/guide';
import { DEFAULT_TARGETS } from '@/domain/types';
import { glasses, verdict } from '@/domain/verdict';
import { Confetti } from '@/features/checkin/Confetti';
import { choicesFor } from '@/features/checkin/labels';
import { Portions, Tips } from '@/features/food/Portions';
import { BigNumber } from '@/ui/BigNumber';
import { Button, IconButton } from '@/ui/Button';
import { Choices } from '@/ui/Choices';
import { CountUp } from '@/ui/CountUp';
import { DayBars } from '@/ui/DayBars';
import { Mark } from '@/ui/Mark';
import { Sheet } from '@/ui/Sheet';
import { Stepper } from '@/ui/Stepper';
import { TAPES } from '@/ui/tapes';
import { TONE, type Tone } from '@/ui/tone';

const SPRING = { type: 'spring', stiffness: 380, damping: 34 } as const;
const SNAP = { type: 'spring', stiffness: 480, damping: 40 } as const;
const POP = { type: 'spring', stiffness: 420, damping: 16 } as const;
const OUT = [0.16, 1, 0.3, 1] as const;
const PILLARS: Tone[] = ['sleep', 'steps', 'exercise', 'food'];
const NAMES = { sleep: 'Sleep', steps: 'Steps', exercise: 'Exercise', food: 'Food' };
const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const number = (n: number) => n.toLocaleString('en-IN');

/** Runs something after a while, and forgets it when the demo is replayed. */
function useLater() {
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  return (run: () => void, ms: number) => void timers.current.push(window.setTimeout(run, ms));
}

function Tick({ className = 'text-2xl', delay = 0 }: { className?: string; delay?: number }) {
  return (
    <svg viewBox="0 0 24 24" className={clsx('size-[1em]', className)} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <motion.path d="M5 12.5 10 17.5 19.5 7" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35, ease: OUT, delay }} />
    </svg>
  );
}

function Bars({ values, tone, delay = 0, className }: { values: number[]; tone: Tone; delay?: number; className?: string }) {
  return (
    <div className={clsx('flex items-stretch gap-1.5', className)} aria-hidden>
      {values.map((v, i) => (
        <span key={i} className="relative flex-1 overflow-hidden">
          <motion.span
            className={clsx('absolute inset-0 rounded-bar', i === values.length - 1 ? TONE[tone].fill : TONE[tone].dim)}
            initial={{ y: '100%' }}
            animate={{ y: `${100 - v}%` }}
            transition={{ type: 'spring', stiffness: 260, damping: 24, delay: delay + i * 0.05 }}
          />
        </span>
      ))}
    </div>
  );
}

function Breathing({ className, busy = true, grow }: { className?: string; busy?: boolean; grow?: MotionValue<number> }) {
  return (
    <span className={clsx('flex items-end gap-1.5', className)} aria-hidden>
      {PILLARS.map((p, i) => (
        <motion.span
          key={`${p}${busy}`}
          className={clsx('h-full w-2.5 origin-bottom rounded-bar', TONE[p].fill)}
          style={busy ? undefined : { scaleY: grow }}
          animate={busy ? { scaleY: [0.35, 1, 0.35] } : undefined}
          transition={{ duration: 1, repeat: Infinity, ease: 'easeInOut', delay: i * 0.12 }}
        />
      ))}
    </span>
  );
}

// ------------------------------------------------------------- everywhere

const pulse = [true, false, true, true, false, true, false].reduce(
  (d, on, i) => `${d}${on ? ` L${i * 16 + 4} 24 L${i * 16 + 6.5} 8 L${i * 16 + 9.5} 38 L${i * 16 + 12} 24` : ''} L${(i + 1) * 16} 24`,
  'M0 24',
);

export function HomeWakes() {
  const tile = (i: number) => ({
    className: 'rounded-tile bg-tile p-4',
    initial: { opacity: 0, y: 26 },
    animate: { opacity: 1, y: 0 },
    transition: { ...SPRING, delay: 0.1 + i * 0.08 },
  });
  return (
    <div className="flex h-full flex-col p-5">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-sm text-quiet">Fri 25 Dec</p>
          <p className="text-xl font-semibold tracking-tight">Good evening, Asha</p>
        </div>
        <span className="flex items-center gap-1.5 rounded-full bg-tile px-3 py-1.5 font-mono text-sm">
          <StarIcon weight="fill" className="text-food" /> 41
        </span>
      </div>
      <div className="mt-4 grid flex-1 grid-cols-2 gap-2.5">
        <motion.div {...tile(0)} className="col-span-2 rounded-tile bg-tile p-4">
          <div className="flex justify-between text-sm">
            <span className="text-soft">Steps</span>
            <span className="text-quiet">of 12,000</span>
          </div>
          <div className="mt-1 flex items-end justify-between gap-6">
            <CountUp to={9481} format={number} className="figure text-4xl leading-none font-semibold" />
            <Bars values={[52, 78, 96, 61, 84, 100, 79]} tone="steps" delay={0.25} className="h-14 w-28" />
          </div>
        </motion.div>
        <motion.div {...tile(1)}>
          <p className="text-sm text-soft">Sleep</p>
          <Bars values={[70, 92, 64, 85, 100, 74, 88]} tone="sleep" delay={0.35} className="mt-2 h-10" />
          <p className="figure mt-2 text-xl font-semibold">7h 35m</p>
        </motion.div>
        <motion.div {...tile(2)}>
          <p className="text-sm text-soft">Exercise</p>
          <svg viewBox="0 0 112 46" className="mt-2 h-10 w-full" fill="none" aria-hidden>
            <motion.path d={pulse} stroke="var(--color-exercise)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.3, ease: 'easeInOut', delay: 0.45 }} />
          </svg>
          <p className="mt-2 text-xl font-semibold tracking-tight">Strength</p>
        </motion.div>
        <motion.div {...tile(3)} className="col-span-2 rounded-tile bg-tile p-4">
          <div className="flex items-baseline justify-between text-sm">
            <span className="text-soft">Food</span>
            <span className="text-quiet">
              <CountUp to={71} className="figure text-lg font-semibold text-text" /> points
            </span>
          </div>
          <div className="mt-2 grid grid-cols-6 gap-2">
            {([['Protein', 1], ['Fiber', 0.8], ['Starch', 1], ['Fun', 1], ['Milk', 0.5], ['Water', 0.9]] as const).map(([label, v], i) => (
              <div key={label} className="text-center text-xs tracking-tight text-quiet">
                <span className="mb-1 block h-1.75 overflow-hidden rounded-full bg-line">
                  <motion.span className="block size-full rounded-full bg-food" initial={{ x: '-101%' }} animate={{ x: `${(v - 1) * 100}%` }} transition={{ type: 'spring', stiffness: 160, damping: 24, delay: 0.55 + i * 0.07 }} />
                </span>
                {label}
              </div>
            ))}
          </div>
        </motion.div>
      </div>
      <motion.div {...tile(4)} className="mt-2.5">
        <Button icon={<ArrowRightIcon weight="bold" />}>Start check-in</Button>
      </motion.div>
    </div>
  );
}

const TABS = [['Home', HouseIcon], ['Food', BowlFoodIcon], ['Stats', ChartBarIcon], ['You', UserIcon]] as const;
export function Tabs() {
  const [[at, way], go] = useState<[number, number]>([0, 1]);
  return (
    <div className="flex h-full flex-col p-5">
      <div className="relative flex-1 overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false} custom={way}>
          <motion.div
            key={at}
            custom={way}
            variants={{ enter: (d: number) => ({ x: d * 32, opacity: 0 }), rest: { x: 0, opacity: 1 }, leave: (d: number) => ({ x: d * -32, opacity: 0 }) }}
            initial="enter"
            animate="rest"
            exit="leave"
            transition={{ ...SNAP, opacity: { duration: 0.14 } }}
            className="w-full"
          >
            <p className="text-2xl font-semibold tracking-tight">{TABS[at]![0]}</p>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {[[2, 1, 1], [2, 2, 2], [2, 2], [1, 1, 2]][at]!.map((span, i) => (
                <span key={i} className={clsx('h-14 rounded-field bg-tile', span === 2 && 'col-span-2')} />
              ))}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
      <nav className="mt-3 flex justify-between rounded-full bg-tile p-1.5" aria-label="Example tab bar">
        {TABS.map(([label, Icon], i) => (
          <button key={label} type="button" aria-label={label} aria-current={i === at ? 'page' : undefined} onClick={() => i !== at && go([i, i > at ? 1 : -1])} className="relative grid size-13 place-content-center rounded-full text-2xl">
            {i === at && <motion.span layoutId="tab" transition={SNAP} className="absolute inset-0 rounded-full bg-text" />}
            <motion.span animate={{ scale: i === at ? [0.8, 1] : 1 }} transition={POP} className={clsx('relative', i === at ? 'text-page' : 'text-edge')}>
              <Icon weight={i === at ? 'fill' : 'regular'} />
            </motion.span>
          </button>
        ))}
      </nav>
    </div>
  );
}

export function Saving() {
  const [state, set] = useState<'rest' | 'busy' | 'done'>('rest');
  const later = useLater();
  const save = () => {
    if (state !== 'rest') return;
    set('busy');
    later(() => set('done'), 1000);
    later(() => set('rest'), 2600);
  };
  return (
    <div className="mx-auto flex h-full max-w-72 flex-col justify-center gap-3 p-5">
      <Button busy={state === 'busy'} onClick={save} icon={state === 'done' ? <Tick /> : <ArrowRightIcon weight="bold" />}>
        {{ rest: 'Save', busy: 'Saving', done: 'Saved' }[state]}
      </Button>
      <Button look="light">Press and hold me</Button>
      <Button look="quiet">Me too</Button>
    </div>
  );
}

export function Loading() {
  const [ready, setReady] = useState(false);
  const later = useLater();
  useEffect(() => later(() => setReady(true), 2800), []); // eslint-disable-line
  return (
    <div className="grid h-full place-content-stretch p-5">
      <AnimatePresence mode="wait" initial={false}>
        {ready ? (
          <motion.div key="ready" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }} className="grid grid-cols-2 grid-rows-[2rem_1fr_1fr] gap-2.5">
            <p className="col-span-2 text-xl font-semibold tracking-tight">Good evening, Asha</p>
            <div className="col-span-2 rounded-tile bg-tile p-4">
              <p className="text-sm text-soft">Steps</p>
              <p className="figure text-3xl font-semibold">9,481</p>
            </div>
            <div className="rounded-tile bg-tile p-4">
              <p className="text-sm text-soft">Sleep</p>
              <p className="figure text-xl font-semibold">7h 35m</p>
            </div>
            <div className="rounded-tile bg-tile p-4">
              <p className="text-sm text-soft">Exercise</p>
              <p className="text-xl font-semibold tracking-tight">Strength</p>
            </div>
          </motion.div>
        ) : (
          <motion.div key="wait" exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="relative grid grid-cols-2 grid-rows-[2rem_1fr_1fr] gap-2.5">
            <span className="shimmer col-span-2 w-48 rounded-full bg-tile" />
            <span className="shimmer col-span-2 rounded-tile bg-tile" />
            <span className="shimmer rounded-tile bg-tile" />
            <span className="shimmer rounded-tile bg-tile" />
            <Breathing className="absolute inset-0 m-auto h-14 w-fit" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Pull() {
  const y = useMotionValue(0);
  const grow = useTransform(y, [0, 80], [0.12, 1]);
  const seen = useTransform(y, [4, 36], [0, 1]);
  const [busy, setBusy] = useState(false);
  const [steps, setSteps] = useState(8120);
  const later = useLater();
  const release = () => {
    if (busy) return;
    if (y.get() < 52) return void animate(y, 0, SPRING);
    setBusy(true);
    animate(y, 76, SPRING);
    later(() => {
      setSteps((s) => s + 437);
      setBusy(false);
      animate(y, 0, SPRING);
    }, 1700);
  };
  return (
    <div className="relative h-full overflow-hidden">
      <motion.div style={{ opacity: seen }} className="absolute inset-x-0 top-4 flex h-11 justify-center">
        <Breathing busy={busy} grow={grow} className="h-full" />
      </motion.div>
      <motion.div style={{ y, touchAction: 'pan-x' }} onPan={(_, p) => !busy && y.set(Math.max(0, p.offset.y) * 0.5)} onPanEnd={release} className="absolute inset-0 cursor-grab bg-page p-5 active:cursor-grabbing">
        <p className="text-xl font-semibold tracking-tight">Good evening, Asha</p>
        <div className="mt-4 rounded-tile bg-tile p-4">
          <p className="text-sm text-soft">Steps</p>
          <Roll text={number(steps)} className="text-4xl font-semibold" />
        </div>
        <p className="mt-6 text-center text-quiet">Pull this page down and let go</p>
      </motion.div>
    </div>
  );
}

// ------------------------------------------------------------- home

const WEEKS = [
  { name: '2 weeks ago', range: '7 to 13 Dec', days: [2, 4, 3, 1, 4, 3, 2] },
  { name: 'Last week', range: '14 to 20 Dec', days: [4, 3, 4, 4, 2, 3, 4] },
  { name: 'This week', range: '21 to 27 Dec', days: [3, 4, 2, 4, 3, -1, -1] },
];
function Dots({ stars }: { stars: number }) {
  return (
    <span className="grid grid-cols-2 gap-1" aria-hidden>
      {PILLARS.map((p, i) => (
        <span key={p} className={clsx('size-2 rounded-full', i < stars ? TONE[p].fill : 'bg-line')} />
      ))}
    </span>
  );
}
export function Weeks() {
  const box = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const [at, setAt] = useState(2);
  const from = useRef(0);
  const width = () => box.current!.clientWidth;
  useEffect(() => x.set(-2 * width()), [x]);
  const go = (to: number, velocity = 0) => {
    const next = Math.min(2, at + 1, Math.max(0, at - 1, to));
    setAt(next);
    animate(x, -next * width(), { ...SNAP, velocity });
  };
  return (
    <div className="flex h-full flex-col justify-center p-5">
      <div className="flex items-center justify-between">
        <IconButton label="Earlier week" onClick={() => go(at - 1)} disabled={at === 0} className="-ml-3"><CaretLeftIcon weight="bold" /></IconButton>
        <div className="text-center">
          <p className="text-lg font-semibold tracking-tight">{WEEKS[at]!.name}</p>
          <p className="text-sm text-quiet">{WEEKS[at]!.range}</p>
        </div>
        <IconButton label="Later week" onClick={() => go(at + 1)} disabled={at === 2} className="-mr-3"><CaretRightIcon weight="bold" /></IconButton>
      </div>
      <div ref={box} className="mt-4 overflow-hidden">
        <motion.div
          style={{ x, touchAction: 'pan-y' }}
          onPanStart={() => void (from.current = x.get())}
          onPan={(_, p) => x.set(from.current + p.offset.x)}
          onPanEnd={(_, p) => go(Math.round(-(from.current + p.offset.x + p.velocity.x * 0.18) / width()), p.velocity.x)}
          className="flex cursor-grab active:cursor-grabbing"
        >
          {WEEKS.map((w) => (
            <div key={w.name} className="grid w-full shrink-0 grid-cols-7 gap-1.5 px-0.5">
              {w.days.map((stars, i) => (
                <div key={i} className="flex flex-col items-center gap-2.5 rounded-field bg-tile py-3.5">
                  <span className="text-sm text-quiet">{LETTERS[i]}</span>
                  <Dots stars={stars} />
                </div>
              ))}
            </div>
          ))}
        </motion.div>
      </div>
      <p className="mt-5 text-center text-quiet">Swipe the days sideways</p>
    </div>
  );
}

export function DayOpens() {
  const [open, setOpen] = useState<number | null>(null);
  const days = WEEKS[1]!.days;
  return (
    <div className="relative flex h-full flex-col justify-center p-5">
      <div className="grid grid-cols-7 gap-1.5">
        {days.map((stars, i) => (
          <motion.button key={i} type="button" layoutId={`day-${i}`} transition={SPRING} style={{ borderRadius: 18 }} onClick={() => setOpen(i)} aria-label={`Open day ${i + 1}`} className="flex flex-col items-center gap-2.5 bg-tile py-3.5">
            <span className="text-sm text-quiet">{LETTERS[i]}</span>
            <Dots stars={stars} />
          </motion.button>
        ))}
      </div>
      <p className="mt-5 text-center text-quiet">Tap a day</p>
      <AnimatePresence>
        {open !== null && (
          <motion.button key="day" type="button" layoutId={`day-${open}`} transition={SPRING} style={{ borderRadius: 24 }} onClick={() => setOpen(null)} className="absolute inset-4 z-1 flex flex-col bg-tile p-5 text-left">
            <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.12 } }} exit={{ opacity: 0, transition: { duration: 0.08 } }} className="flex h-full flex-col">
              <span className="flex items-center justify-between text-xl font-semibold tracking-tight">
                {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][open]} <XIcon className="text-soft" />
              </span>
              {([['sleep', '7h 35m'], ['steps', '12,480'], ['exercise', 'Strength'], ['food', '71 points']] as const).map(([p, v], i) => (
                <motion.span key={p} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.12 + i * 0.05 }} className="flex flex-1 items-center gap-3 border-b border-line last:border-0">
                  <StarIcon weight={i < days[open]! ? 'fill' : 'regular'} className={clsx('text-xl', i < days[open]! ? TONE[p].icon : 'text-edge')} />
                  <span className="flex-1 text-soft">{NAMES[p]}</span>
                  <span className="font-semibold">{v}</span>
                </motion.span>
              ))}
            </motion.span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Grow() {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative h-full p-5">
      <p className="text-xl font-semibold tracking-tight">Good evening, Asha</p>
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <span className="col-span-2 h-20 rounded-tile bg-tile" />
        <span className="h-20 rounded-tile bg-tile" />
        <span className="h-20 rounded-tile bg-tile" />
      </div>
      <motion.div layout transition={{ type: 'spring', stiffness: 300, damping: 34 }} style={{ borderRadius: open ? 31 : 29 }} className={clsx('absolute z-1 overflow-hidden bg-page', open ? 'inset-0' : 'inset-x-5 bottom-5 h-14.5')}>
        <motion.span className="absolute inset-0 bg-steps" initial={false} animate={{ opacity: open ? 0 : 1 }} transition={{ duration: 0.28 }} />
        {open ? (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.14 }} className="relative p-5">
            <IconButton label="Close" onClick={() => setOpen(false)} className="-mt-2 -ml-3"><XIcon weight="bold" /></IconButton>
            <p className="mt-2 text-2xl leading-tight font-semibold tracking-tight">How long did you sleep last night?</p>
            <Bars values={[70, 92, 64, 85, 100, 74, 88]} tone="sleep" delay={0.2} className="mt-5 h-24 w-3/4" />
          </motion.div>
        ) : (
          <motion.button layout="position" type="button" onClick={() => setOpen(true)} className="absolute inset-0 flex items-center justify-center gap-2.5 text-lg font-semibold tracking-tight text-steps-ink">
            Start check-in <ArrowRightIcon weight="bold" />
          </motion.button>
        )}
      </motion.div>
    </div>
  );
}

export function StarsFly() {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [count, setCount] = useState(41);
  useEffect(() => setWidth(box.current!.clientWidth), []);
  return (
    <div ref={box} className="relative h-full p-5">
      <motion.span key={count} initial={count === 41 ? false : { scale: 1.28 }} animate={{ scale: 1 }} transition={POP} className="absolute top-5 right-5 flex origin-right items-center gap-1.5 rounded-full bg-tile px-3.5 py-2 text-lg">
        <StarIcon weight="fill" className="text-food" /> <Roll text={String(count)} className="font-semibold" />
      </motion.span>
      <p className="text-xl font-semibold tracking-tight">Asha's day</p>
      <p className="absolute inset-x-0 bottom-7 text-center text-soft">Friday is saved</p>
      {width > 0 &&
        PILLARS.map((p, i) => {
          const x = width / 2 - 98 + i * 52;
          return (
            <motion.span
              key={p}
              className="absolute top-0 left-0 text-4xl"
              initial={{ x, y: 215, scale: 0, opacity: 1 }}
              animate={{ x: [x, x, width - 88], y: [215, 215, 28], scale: [0, 1, 0.45], opacity: [1, 1, 0] }}
              transition={{
                duration: 1.25,
                delay: 0.1 + i * 0.16,
                times: [0, 0.35, 1],
                x: { duration: 1.25, delay: 0.1 + i * 0.16, times: [0, 0.35, 1], ease: ['linear', 'easeIn'] },
                y: { duration: 1.25, delay: 0.1 + i * 0.16, times: [0, 0.35, 1], ease: ['linear', 'easeOut'] },
                opacity: { duration: 1.25, delay: 0.1 + i * 0.16, times: [0, 0.94, 1] },
              }}
              onAnimationComplete={() => setCount((c) => c + 1)}
            >
              <StarIcon weight="fill" className={TONE[p].icon} />
            </motion.span>
          );
        })}
    </div>
  );
}

// ------------------------------------------------------------- check-in

const ASK = [
  ['How long did you sleep last night?', '7h 35m'],
  ['How many steps did you walk today?', '9,481'],
  ['How many protein servings today?', '3.5'],
  ['How much water did you drink today?', '2.25'],
] as const;
export function Questions() {
  const [[at, way], go] = useState<[number, number]>([0, 1]);
  const move = (d: number) => go([Math.min(3, Math.max(0, at + d)), d]);
  return (
    <div className="flex h-full flex-col p-5">
      <div className="flex items-center justify-between">
        <IconButton label="Back" onClick={() => move(-1)} disabled={at === 0} className="-ml-3"><CaretLeftIcon weight="bold" /></IconButton>
        <div className="flex gap-1.25" aria-hidden>
          {ASK.map((_, i) => (
            <span key={i} className="h-1.25 w-6 overflow-hidden rounded-full bg-line">
              <motion.span className="block size-full rounded-full bg-steps" initial={false} animate={{ x: i <= at ? '0%' : '-101%' }} transition={{ duration: 0.25, ease: OUT }} />
            </span>
          ))}
        </div>
        <span className="w-9" />
      </div>
      <div className="relative flex-1 overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false} custom={way}>
          <motion.div
            key={at}
            custom={way}
            variants={{ enter: (d: number) => ({ x: d * 56, opacity: 0 }), rest: { x: 0, opacity: 1 }, leave: (d: number) => ({ x: d * -56, opacity: 0 }) }}
            initial="enter"
            animate="rest"
            exit="leave"
            transition={{ type: 'spring', stiffness: 420, damping: 42, opacity: { duration: 0.16 } }}
            className="w-full pt-2"
          >
            <p className="text-2xl leading-tight font-semibold tracking-tight">{ASK[at]![0]}</p>
            <p className="figure mt-6 text-5xl leading-none font-semibold">{ASK[at]![1]}</p>
          </motion.div>
        </AnimatePresence>
      </div>
      <Button look="light" onClick={() => (at === 3 ? go([0, -1]) : move(1))} icon={<ArrowRightIcon weight="bold" />}>{at === 3 ? 'Start again' : 'Next'}</Button>
    </div>
  );
}

const TODAY = '2026-12-25';
export function Walk() {
  const [steps, set] = useState(9481);
  const past = [10200, 11800, 13100, 8900, 12250, 10700];
  const bars = [...past.map((value, i) => ({ day: addDays(TODAY, i - 6), value })), { day: TODAY, value: steps }];
  return (
    <div className="flex h-full flex-col justify-between p-5">
      <DayBars bars={bars} current={TODAY} goal={12000} goalLabel="12,000" tone="steps" summary="Example: steps over seven days" className="h-32" />
      <div>
        <BigNumber text={number(steps)} edit={{ value: steps, min: 0, max: 30000, decimals: 0, label: 'Example steps', onChange: set }} />
        <p className="mt-2 text-sm text-soft">{verdict('steps', steps, DEFAULT_TARGETS).text}</p>
      </div>
      <Stepper name="Example steps ruler" value={steps} valueText={`${number(steps)} steps`} min={0} max={30000} tape={TAPES.steps} tone="steps" onChange={set} />
    </div>
  );
}

export function GoalHit() {
  const [hit, setHit] = useState(false);
  const goal = 30;
  return (
    <div className="flex h-full flex-col justify-center p-5">
      <div className="relative h-52">
        <div className="flex h-full items-stretch justify-between pr-16" aria-hidden>
          {[58, 40, 66, 36, 48, 62].map((v, i) => (
            <span key={i} className="relative w-6 overflow-hidden"><span className={clsx('absolute inset-0 rounded-t-bar', TONE.steps.dim)} style={{ transform: `translateY(${v}%)` }} /></span>
          ))}
          <span className="relative w-6 overflow-hidden">
            <motion.span className="absolute inset-0 rounded-t-bar bg-steps" initial={{ y: '72%' }} animate={{ y: '18%' }} transition={{ duration: 1.5, delay: 0.4, ease: 'easeOut' }} onUpdate={(v) => parseFloat(String(v.y)) < goal && setHit(true)} />
          </span>
        </div>
        <span className="absolute right-16 left-0 border-t-2 border-dashed border-soft" style={{ top: `${goal}%` }} />
        <motion.span className="absolute right-16 left-0 h-0.5 origin-left rounded-full bg-steps" style={{ top: `${goal}%` }} initial={{ scaleX: 0 }} animate={{ scaleX: hit ? 1 : 0 }} transition={{ duration: 0.4, ease: OUT }} />
        <span className="absolute right-0 w-12 -translate-y-1/2 text-right" style={{ top: `${goal}%` }}>
          <AnimatePresence mode="wait" initial={false}>
            {hit ? (
              <motion.span key="star" className="relative inline-block text-4xl text-steps" initial={{ scale: 0, rotate: -50 }} animate={{ scale: 1, rotate: 0 }} transition={POP}>
                <motion.span className="absolute inset-0 rounded-full border-2 border-steps" initial={{ scale: 0.4, opacity: 0.9 }} animate={{ scale: 2.1, opacity: 0 }} transition={{ duration: 0.6, ease: 'easeOut' }} />
                <StarIcon weight="fill" />
              </motion.span>
            ) : (
              <motion.span key="goal" exit={{ opacity: 0, scale: 0.6 }} transition={{ duration: 0.1 }} className="inline-block font-mono text-sm text-soft">12,000</motion.span>
            )}
          </AnimatePresence>
        </span>
      </div>
      <p className="mt-4 h-6 text-center text-soft">{hit ? 'That meets your goal of 12,000.' : ''}</p>
    </div>
  );
}

export function Pick() {
  const [value, set] = useState<string>('done');
  return (
    <div className="flex h-full flex-col justify-center p-5">
      <Choices name="example" legend="Did you exercise today?" choices={choicesFor('exercise')} value={value} onChange={set} />
    </div>
  );
}

export function Help() {
  const [open, setOpen] = useState(false);
  const g = guide('protein');
  return (
    <div className="mx-auto flex h-full max-w-72 flex-col justify-center gap-4 p-5 text-center">
      <p className="text-2xl leading-tight font-semibold tracking-tight">How many protein servings today?</p>
      <Button look="quiet" onClick={() => setOpen(true)}>What counts as protein?</Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Protein" footer={<Button look="light" onClick={() => setOpen(false)}>Got it</Button>}>
        <div className="text-left">
          <Portions guide={g} />
          <h3 className="mt-5 mb-3 text-lg font-semibold">Good to know</h3>
          <Tips guide={g} />
        </div>
      </Sheet>
    </div>
  );
}

export function Finish() {
  return (
    <div className="relative flex h-full flex-col p-5">
      <Confetti />
      <p className="text-2xl font-semibold tracking-tight">All four stars</p>
      <div className="flex flex-1 justify-between gap-3 py-4">
        {PILLARS.map((p, i) => (
          <div key={p} className="flex flex-1 flex-col items-center gap-2">
            <motion.span className="text-2xl" initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 16, delay: 0.45 + i * 0.12 }}>
              <StarIcon weight="fill" className={TONE[p].icon} />
            </motion.span>
            <span className="relative w-full flex-1 overflow-hidden rounded-field bg-tile">
              <motion.span className={clsx('absolute inset-0 rounded-field', TONE[p].fill)} initial={{ y: '100%' }} animate={{ y: `${[6, 0, 0, 4][i]}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20, delay: 0.1 + i * 0.08 }} />
            </span>
            <span className="text-sm text-soft">{NAMES[p]}</span>
          </div>
        ))}
      </div>
      <p className="flex items-baseline justify-between border-t border-line pt-3">
        <span className="text-soft">Day score</span>
        <CountUp to={99} className="figure text-3xl font-semibold" />
      </p>
    </div>
  );
}

// ------------------------------------------------------------- stats

const LINES = [
  { name: '2 weeks ago', values: [58, 71, 66, 80, 62, 74, 69] },
  { name: 'Last week', values: [72, 64, 83, 78, 90, 71, 86] },
  { name: 'This week', values: [76, 88, 79, 94, 84, 91, 97] },
];
const CHART = { w: 300, h: 150 };
const px = (i: number) => 8 + (i * (CHART.w - 16)) / 6;
const py = (v: number) => CHART.h - 8 - ((v - 45) / 55) * (CHART.h - 20);
function curve(values: number[]): string {
  return values.reduce((d, v, i) => {
    if (!i) return `M${px(0)} ${py(v)}`;
    const mid = (px(i - 1) + px(i)) / 2;
    return `${d} C${mid} ${py(values[i - 1]!)} ${mid} ${py(v)} ${px(i)} ${py(v)}`;
  }, '');
}
export function Line({ scrub = false, arrows = false }: { scrub?: boolean; arrows?: boolean }) {
  const [week, setWeek] = useState(2);
  const [at, setAt] = useState<number | null>(scrub ? 3 : null);
  const { values, name } = LINES[week]!;
  const mix = useMotionValue(1);
  const shape = useRef({ from: values, to: values });
  const now = () => shape.current.from.map((v, i) => v + (shape.current.to[i]! - v) * mix.get());
  const line = useTransform(mix, () => curve(now()));
  const area = useTransform(mix, () => `${curve(now())} L${px(6)} ${CHART.h} L${px(0)} ${CHART.h} Z`);
  const go = (to: number) => {
    if (to < 0 || to > 2) return;
    shape.current = { from: now(), to: LINES[to]!.values };
    mix.set(0);
    animate(mix, 1, { type: 'spring', stiffness: 170, damping: 24 });
    setWeek(to);
  };
  const shown = at ?? 6;
  const mean = Math.round(values.reduce((a, b) => a + b) / 7);
  return (
    <div className="flex h-full flex-col justify-center p-5">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-soft">{scrub ? ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][shown] : 'Day score'}</p>
          <p className="text-sm text-quiet">{name}</p>
        </div>
        <Roll text={String(scrub ? values[shown] : mean)} className="text-4xl font-semibold" />
      </div>
      <svg
        viewBox={`0 0 ${CHART.w} ${CHART.h}`}
        className={clsx('mt-3 w-full overflow-visible', scrub && 'cursor-ew-resize')}
        style={{ touchAction: scrub ? 'pan-y' : undefined }}
        onPointerMove={(e) => {
          if (!scrub) return;
          const r = e.currentTarget.getBoundingClientRect();
          setAt(Math.min(6, Math.max(0, Math.round((((e.clientX - r.left) / r.width) * CHART.w - 8) / ((CHART.w - 16) / 6)))));
        }}
        role="img"
        aria-label="Example line of seven day scores"
      >
        <defs>
          <linearGradient id="under" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--color-steps)" stopOpacity="0.28" />
            <stop offset="1" stopColor="var(--color-steps)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <motion.path d={area} fill="url(#under)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: scrub || arrows ? 0 : 0.7 }} />
        {scrub && <motion.line initial={false} animate={{ x: px(shown) }} transition={SNAP} x1={0} x2={0} y1={0} y2={CHART.h} stroke="var(--color-edge)" strokeWidth="1.5" />}
        <motion.path d={line} fill="none" stroke="var(--color-steps)" strokeWidth="3" strokeLinecap="round" initial={{ pathLength: scrub || arrows ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, ease: 'easeInOut' }} />
        <motion.circle r="6.5" fill="var(--color-steps)" stroke="var(--color-text)" strokeWidth="3" initial={scrub || arrows ? false : { cx: px(6), cy: py(values[6]!), scale: 0 }} animate={{ cx: px(shown), cy: py(values[shown]!), scale: 1 }} transition={scrub || arrows ? SNAP : { ...POP, delay: 1 }} />
      </svg>
      <div className="mt-2 flex justify-between px-0.5 text-sm text-quiet" aria-hidden>
        {LETTERS.map((l, i) => <span key={i} className={clsx('w-4 text-center', scrub && i === shown && 'font-semibold text-text')}>{l}</span>)}
      </div>
      {arrows && (
        <div className="mt-3 flex justify-between gap-2.5">
          <Button look="quiet" className="min-h-12" disabled={week === 0} onClick={() => go(week - 1)}>Earlier</Button>
          <Button look="quiet" className="min-h-12" disabled={week === 2} onClick={() => go(week + 1)}>Later</Button>
        </div>
      )}
      {scrub && <p className="mt-3 text-center text-quiet">Slide across the line</p>}
    </div>
  );
}

export function Road() {
  const at = useMotionValue(0);
  const x = useTransform(at, (v) => `${v * 100}%`);
  const fill = useTransform(at, (v) => `${(v - 1) * 100}%`);
  const text = useTransform(at, (v) => (70 - v * 7).toFixed(1));
  const [passed, setPassed] = useState(0);
  useEffect(() => {
    const stop = at.on('change', (v) => setPassed(v));
    const run = animate(at, 0.52, { duration: 1.6, ease: 'easeInOut', delay: 0.3 });
    return () => (stop(), run.stop());
  }, [at]);
  return (
    <div className="flex h-full flex-col justify-center p-7">
      <div className="relative h-20">
        <motion.div className="absolute inset-x-0 bottom-0" style={{ x }}>
          <span className="absolute bottom-3 left-0 -translate-x-1/2 rounded-full bg-text px-3.5 py-1.5 font-mono text-lg font-semibold whitespace-nowrap text-page">
            <motion.span>{text}</motion.span> kg
          </span>
        </motion.div>
      </div>
      <div className="relative h-3 rounded-full bg-line">
        <span className="absolute inset-0 overflow-hidden rounded-full"><motion.span className="block size-full rounded-full bg-text" style={{ x: fill }} /></span>
        {[0.25, 0.5, 0.75, 1].map((m) => (
          <motion.span key={m} initial={false} animate={passed >= m ? { scale: [1, 1.7, 1.15] } : { scale: 1 }} transition={{ duration: 0.45 }} style={{ left: `${m * 100}%` }} className={clsx('absolute top-1/2 -mt-2.5 -ml-2.5 grid size-5 place-content-center rounded-full border-3 border-page text-xs', passed >= m ? 'bg-steps text-steps-ink' : 'bg-edge')}>
            {passed >= m && <Tick className="text-xs" />}
          </motion.span>
        ))}
      </div>
      <div className="mt-4 flex justify-between text-sm text-quiet"><span>Start 70</span><span>Goal 63</span></div>
    </div>
  );
}

export function Badge() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-5" style={{ perspective: 700 }}>
      <motion.div className="relative size-40" initial={{ rotateY: 180, scale: 0.6 }} animate={{ rotateY: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 90, damping: 11, delay: 0.15 }}>
        <svg viewBox="0 0 160 160" className="size-full -rotate-90" fill="none" aria-hidden>
          <circle cx="80" cy="80" r="66" fill="var(--color-tile)" />
          {PILLARS.map((p, i) => (
            <motion.circle key={p} cx="80" cy="80" r="74" stroke={`var(--color-${p})`} strokeWidth="6" strokeLinecap="round" style={{ rotate: i * 90 + 6 }} initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 0.215, opacity: 1 }} transition={{ duration: 0.55, ease: OUT, delay: 0.75 + i * 0.12 }} />
          ))}
        </svg>
        <span className="absolute inset-0 grid place-content-center text-center">
          <span className="figure text-5xl leading-none font-semibold">7</span>
          <span className="text-sm text-soft">days</span>
        </span>
        <span className="absolute inset-4 overflow-hidden rounded-full" aria-hidden>
          <motion.span className="absolute inset-y-0 w-10 -skew-x-12 bg-text/25" initial={{ x: -70 }} animate={{ x: 190 }} transition={{ duration: 0.8, delay: 1.35, ease: 'easeInOut' }} />
        </span>
      </motion.div>
      <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.85 }} className="text-center">
        <span className="block text-xl font-semibold tracking-tight">A full week</span>
        <span className="text-soft">Seven check-ins in a row</span>
      </motion.p>
    </div>
  );
}

// ------------------------------------------------------------- food, reminders, watch

export function FoodList() {
  const [open, setOpen] = useState(0);
  return (
    <motion.ul layout className="flex h-full flex-col gap-2.5 p-5">
      {(['protein', 'fiber', 'starch'] as const).map((id, i) => {
        const g = guide(id);
        const on = open === i;
        return (
          <motion.li key={id} layout transition={SPRING} style={{ borderRadius: 24 }} className="overflow-hidden bg-tile">
            <motion.button layout="position" transition={SPRING} type="button" aria-expanded={on} onClick={() => setOpen(on ? -1 : i)} className="flex min-h-14 w-full items-center justify-between px-5 text-lg font-semibold tracking-tight">
              {g.name}
              <motion.span animate={{ rotate: on ? 180 : 0 }} transition={SPRING} className="text-quiet"><CaretDownIcon weight="bold" /></motion.span>
            </motion.button>
            <AnimatePresence initial={false}>
              {on && (
                <motion.ul layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.08 } }} exit={{ opacity: 0, transition: { duration: 0.08 } }} className="px-5 pb-4">
                  {g.portions.slice(0, 3).map((p) => (
                    <li key={p.food} className="flex justify-between border-t border-line py-2 text-sm"><span>{p.food}</span><span className="text-quiet">{p.amount}</span></li>
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>
          </motion.li>
        );
      })}
    </motion.ul>
  );
}

function Switch({ on, onChange, label }: { on: boolean; onChange: (on: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className="relative flex h-9 w-16 shrink-0 items-center overflow-hidden rounded-full bg-line p-1">
      <motion.span className="absolute inset-0 bg-steps" initial={false} animate={{ opacity: on ? 1 : 0 }} transition={{ duration: 0.18 }} />
      <motion.span initial={false} animate={{ x: on ? 28 : 0 }} transition={{ type: 'spring', stiffness: 560, damping: 30 }} className={clsx('relative size-7 rounded-full', on ? 'bg-steps-ink' : 'bg-soft')} />
    </button>
  );
}
export function Reminder() {
  const [on, set] = useState<Record<string, boolean>>({ 'Daily check-in': false, 'Weekly weight': true });
  useEffect(() => {
    const t = setTimeout(() => set((s) => ({ ...s, 'Daily check-in': true })), 700);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="flex h-full flex-col justify-center gap-2.5 p-5">
      {Object.entries(on).map(([name, is]) => (
        <div key={name} className="flex items-center gap-4 rounded-tile bg-tile p-5">
          <motion.span style={{ originY: 0.1 }} animate={{ rotate: is ? [0, 18, -15, 10, -6, 0] : 0 }} transition={{ duration: 0.75 }} className={clsx('text-3xl', is ? 'text-text' : 'text-edge')}>
            <BellIcon weight={is ? 'fill' : 'regular'} />
          </motion.span>
          <div className="flex-1">
            <p className="font-semibold">{name}</p>
            <p className="text-sm text-quiet">{is ? (name.startsWith('Daily') ? 'Every evening at 8 pm' : 'Sundays at 8 am') : 'Off'}</p>
          </div>
          <Switch on={is} onChange={(v) => set({ ...on, [name]: v })} label={name} />
        </div>
      ))}
    </div>
  );
}

export function Preview() {
  const [hour, set] = useState(8);
  return (
    <div className="relative flex h-full flex-col justify-end p-5">
      <AnimatePresence mode="popLayout">
        <motion.div key={hour} initial={{ y: -130, opacity: 0.4 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -130, opacity: 0, transition: { duration: 0.18 } }} transition={{ type: 'spring', stiffness: 260, damping: 24, delay: 0.1 }} className="absolute inset-x-4 top-4 flex items-start gap-3.5 rounded-tile bg-raised p-4">
          <Mark className="mt-0.5 h-9 shrink-0" />
          <div className="flex-1">
            <p className="flex justify-between text-sm text-quiet"><span>SBM</span><span>{hour}:00 pm</span></p>
            <p className="font-semibold">Time for your check-in</p>
            <p className="text-sm text-soft">Your watch has sleep and steps ready.</p>
          </div>
        </motion.div>
      </AnimatePresence>
      <p className="mb-3 text-soft">Remind me at</p>
      <div className="grid grid-cols-3 gap-2 rounded-full bg-tile p-1.5">
        {[7, 8, 9].map((h) => (
          <button key={h} type="button" onClick={() => set(h)} className="relative min-h-12 rounded-full font-semibold">
            {h === hour && <motion.span layoutId="hour" transition={SNAP} className="absolute inset-0 rounded-full bg-text" />}
            <span className={clsx('relative', h === hour ? 'text-page' : 'text-soft')}>{h} pm</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Every digit rolls to its new value on its own. */
function Roll({ text, className }: { text: string; className?: string }) {
  return (
    <span className={clsx('figure inline-flex leading-none whitespace-pre', className)}>
      <span className="sr-only">{text}</span>
      {[...text].map((c, i) => (
        <span key={text.length - i} aria-hidden className="inline-block h-[1.1em] overflow-hidden leading-[1.1]">
          {/\d/.test(c) ? (
            <motion.span className="block" initial={{ y: '0%' }} animate={{ y: `${-10 * Number(c)}%` }} transition={{ type: 'spring', stiffness: 150, damping: 21, delay: i * 0.05 }}>
              {'0123456789'.split('').map((n) => <span key={n} className="block h-[1.1em]">{n}</span>)}
            </motion.span>
          ) : c}
        </span>
      ))}
    </span>
  );
}
export function WatchReads() {
  const [done, setDone] = useState(false);
  const later = useLater();
  useEffect(() => later(() => setDone(true), 1900), []); // eslint-disable-line
  return (
    <div className="flex h-full flex-col justify-center gap-2.5 p-5">
      <div className="flex items-center gap-4 pb-2">
        <span className="relative grid size-14 place-content-center text-2xl">
          <svg viewBox="0 0 56 56" className="absolute inset-0" fill="none" aria-hidden>
            <circle cx="28" cy="28" r="25" stroke="var(--color-line)" strokeWidth="4" />
            <motion.circle cx="28" cy="28" r="25" stroke="var(--color-steps)" strokeWidth="4" strokeLinecap="round" initial={{ pathLength: 0.25, rotate: 0 }} animate={done ? { pathLength: 1, rotate: 720 } : { pathLength: 0.25, rotate: 540 }} transition={done ? { duration: 0.5, ease: OUT } : { duration: 1.9, ease: 'linear' }} />
          </svg>
          {done ? <Tick className="text-3xl text-steps" delay={0.2} /> : <WatchIcon className="text-soft" />}
        </span>
        <p className="font-semibold">{done ? 'Up to date' : 'Reading your watch'}</p>
      </div>
      {([['Steps', done ? '9,481' : '8,120'], ['Sleep', done ? '7h 35m' : '0h 00m']] as const).map(([label, v]) => (
        <div key={label} className="flex items-center justify-between rounded-tile bg-tile px-5 py-4">
          <span className="text-soft">{label}</span>
          <Roll text={v} className="text-2xl font-semibold" />
        </div>
      ))}
    </div>
  );
}

// ------------------------------------------------------------- ideas

export function Glass() {
  const [water, set] = useState(1.25);
  const level = useMotionValue(0);
  useEffect(() => {
    const run = animate(level, water / 3, { type: 'spring', stiffness: 90, damping: 13 });
    return () => run.stop();
  }, [water, level]);
  const y = useTransform(level, (v) => 152 - Math.min(1, v) * 136);
  return (
    <div className="flex h-full flex-col justify-between p-5">
      <div className="flex items-center justify-center gap-7">
        <svg viewBox="0 0 120 160" className="h-40" aria-hidden>
          <clipPath id="glass"><path d="M14 8h92l-10 134a10 10 0 0 1-10 9H34a10 10 0 0 1-10-9Z" /></clipPath>
          <g clipPath="url(#glass)">
            <motion.g style={{ y }}>
              <motion.path d="M-120 6q15-9 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0V170H-120Z" fill="var(--color-soft)" opacity="0.45" animate={{ x: [0, 60] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'linear' }} />
              <motion.path d="M-120 9q15 8 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0V170H-120Z" fill="var(--color-soft)" opacity="0.4" animate={{ x: [60, 0] }} transition={{ duration: 3.1, repeat: Infinity, ease: 'linear' }} />
            </motion.g>
          </g>
          <path d="M14 8h92l-10 134a10 10 0 0 1-10 9H34a10 10 0 0 1-10-9Z" fill="none" stroke="var(--color-edge)" strokeWidth="4" strokeLinejoin="round" />
        </svg>
        <div className="w-28">
          <p className="figure text-4xl leading-none font-semibold">{water}</p>
          <p className="mt-1 text-sm text-quiet">litres, {glasses(water)}</p>
        </div>
      </div>
      <Stepper name="Example water" value={water} valueText={`${water} litres`} min={0} max={6} tape={TAPES.litres} tone="food" onChange={set} />
    </div>
  );
}

export function Night() {
  const [minutes, set] = useState(390);
  const at = useMotionValue(0);
  useEffect(() => {
    const run = animate(at, Math.min(1, Math.max(0, (minutes - 180) / 360)), { type: 'spring', stiffness: 110, damping: 18 });
    return () => run.stop();
  }, [minutes, at]);
  const x = useTransform(at, (v) => 24 + v * 218);
  const y = useTransform(at, (v) => 120 - Math.sin(v * Math.PI * 0.62) * 104);
  const sky = useMemo(() => Array.from({ length: 22 }, (_, i) => ({ x: (i * 67) % 296, y: (i * 41) % 118, d: 1.4 + (i % 5) * 0.5 })), []);
  return (
    <div className="flex h-full flex-col justify-between p-5">
      <svg viewBox="0 0 300 150" className="w-full overflow-visible" aria-hidden>
        {sky.map((s, i) => (
          <motion.circle key={i} cx={s.x} cy={s.y} r={i % 3 ? 1.3 : 2} fill="var(--color-text)" animate={{ opacity: [0.2, 0.9, 0.2] }} transition={{ duration: s.d + 1, repeat: Infinity, delay: s.d }} />
        ))}
        <motion.g style={{ x, y }}><MoonIcon width={46} height={46} weight="fill" color="var(--color-sleep)" /></motion.g>
        <path d="M0 150q40-26 86-14t96-6 118 8v12Z" fill="var(--color-tile)" />
      </svg>
      <p className="figure text-4xl leading-none font-semibold">{Math.floor(minutes / 60)}h {String(minutes % 60).padStart(2, '0')}m</p>
      <Stepper name="Example sleep" value={minutes} valueText={`${minutes} minutes`} min={0} max={840} tape={TAPES.time} tone="sleep" onChange={set} />
    </div>
  );
}

export type Part = () => ReactNode;

import { clsx } from 'clsx';
import { animate, motion, useMotionValue, useTransform, type MotionValue } from 'motion/react';
import { useId, useLayoutEffect, useMemo, useRef } from 'react';
import { chartTop, curve, runs, type Spot } from '@/domain/chart';
import type { Day } from '@/domain/day';
import type { Trend } from '@/domain/stats';
import { MOVE, OUT, POP } from '@/ui/springs';
import { TONE, type Tone } from '@/ui/tone';
import { useFirstReach } from './drawn';

const W = 350;
/** Room above the highest value and below zero, so no dot is cut off. */
const HEAD = 12;
const FOOT = 8;
const DRAW = 1.1;

interface Props {
  trend: Trend;
  long: boolean;
  tone: Tone;
  height: number;
  at: number | null;
  today: Day;
}

interface Shape {
  /** Heights on the picture, one per place. An unknown one has none. */
  ys: (number | null)[];
  bands: [top: number, bottom: number][];
}

/**
 * One shape on its way to another. A place that was a hole has no height to come from, so there the line
 * starts where it belongs.
 */
const blend = (from: Shape, to: Shape, share: number): Shape => {
  const between = (a: number, b: number) => a + (b - a) * share;
  return {
    ys: to.ys.map((y, i) => (y === null ? null : between(from.ys[i] ?? y, y))),
    bands: to.bands.map((b, i) => [between(from.bands[i]![0], b[0]), between(from.bands[i]![1], b[1])]),
  };
};

/** The line of a week over the band of its goal. A day that is not known is a hole in the line. */
export function LineChart({ trend, long, tone, height, at, today }: Props) {
  const id = useId();
  const { points } = trend;
  const { ref, plays, drawn, still } = useFirstReach<SVGSVGElement>(`${trend.id}-line`);
  const count = points.length;
  const x = (i: number) => ((i + 0.5) * W) / count;
  const ground = height - FOOT;

  const shape = useMemo<Shape>(() => {
    const top = chartTop(trend, long);
    const y = (v: number) => ground - (Math.min(1, Math.max(0, v / top)) * (ground - HEAD));
    return {
      ys: trend.points.map((p) => (p.value === null ? null : y(p.value))),
      bands: trend.points.map(({ goal }) => [goal.to === null ? HEAD - 6 : y(goal.to), y(goal.from ?? 0)]),
    };
  }, [trend, long, ground]);

  // The line bends from the week it showed into the new one.
  const mix = useMotionValue(1);
  const bend = useRef({ from: shape, to: shape });
  const now = () => blend(bend.current.from, bend.current.to, mix.get());
  useLayoutEffect(() => {
    if (bend.current.to === shape) return;
    bend.current = { from: blend(bend.current.from, bend.current.to, mix.get()), to: shape };
    mix.set(0);
    if (still) {
      mix.set(1);
      return;
    }
    const run = animate(mix, 1, MOVE);
    return () => run.stop();
  }, [shape, still, mix]);

  const parts = () => {
    const { ys } = now();
    return runs(ys.map((y) => y !== null)).map(([a, b]) => ys.slice(a, b + 1).map((y, k): Spot => [x(a + k), y!]));
  };
  const line = useTransform(mix, () => parts().filter((p) => p.length > 1).map(curve).join(''));
  const area = useTransform(mix, () =>
    parts().filter((p) => p.length > 1).map((p) => `${curve(p)}L${p.at(-1)![0]} ${ground}L${p[0]![0]} ${ground}Z`).join(''),
  );
  const step = W / count;
  const goal = useTransform(mix, () => {
    const { bands } = now();
    const edge = (side: 0 | 1) => bands.flatMap((b, i) => [[Math.max(6, i * step), b[side]], [Math.min(W - 6, (i + 1) * step), b[side]]]);
    return `M${[...edge(0), ...edge(1).toReversed()].map(([a, b]) => `${a} ${b}`).join('L')}Z`;
  });

  const newest = points.findLastIndex((p) => p.value !== null);
  const marked = at ?? newest;
  const spot = shape.ys[marked] ?? null;
  const later = plays ? DRAW * 0.8 : 0;

  return (
    <svg ref={ref} viewBox={`0 0 ${W} ${height}`} className={clsx('block w-full', TONE[tone].icon)} fill="none">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.26" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g opacity="0.17">
        <motion.path d={goal} fill="currentColor" stroke="currentColor" strokeWidth="6" strokeLinejoin="round" />
      </g>
      {points.map((p, i) => p.value === null && p.day <= today && <Hole key={p.day} x={x(i)} y={ground} on={i === at} />)}
      <motion.path d={area} fill={`url(#${id})`} initial={plays ? { opacity: 0 } : false} animate={{ opacity: drawn ? 1 : 0 }} transition={{ duration: 0.6, delay: plays ? DRAW * 0.6 : 0 }} />
      {at !== null && <line x1={x(at)} x2={x(at)} y1={HEAD - 6} y2={ground} className="stroke-edge" strokeWidth="1.5" />}
      <motion.path
        d={line}
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={plays ? { pathLength: 0, opacity: 0 } : false}
        animate={drawn ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
        transition={{ duration: plays ? DRAW : 0, ease: 'easeInOut', opacity: { duration: 0 } }}
      />
      <motion.g initial={plays ? { opacity: 0 } : false} animate={{ opacity: drawn ? 1 : 0 }} transition={{ duration: 0.3, ease: OUT, delay: later }}>
        {points.map((p, i) => p.value !== null && <Dot key={p.day} mix={mix} y={() => now().ys[i] ?? ground} x={x(i)} full={p.hit} />)}
      </motion.g>
      {spot !== null && (
        <motion.g initial={false} animate={{ x: x(marked), y: spot }} transition={MOVE}>
          <motion.circle r="7" className={clsx('stroke-text', points[marked]!.hit ? 'fill-current' : 'fill-tile')} strokeWidth="3" initial={plays ? { scale: 0 } : false} animate={{ scale: drawn ? 1 : 0 }} transition={{ ...POP, delay: later }} />
        </motion.g>
      )}
    </svg>
  );
}

/** Full when the goal was reached, open when it was not. */
function Dot({ mix, x, y, full }: { mix: MotionValue<number>; x: number; y: () => number; full: boolean }) {
  const cy = useTransform(mix, y);
  return <motion.circle cx={x} cy={cy} r="4.5" stroke="currentColor" strokeWidth="2.5" className={full ? 'fill-current' : 'fill-tile'} />;
}

/** Nothing is known here, which is not the same as zero. */
const Hole = ({ x, y, on }: { x: number; y: number; on: boolean }) => (
  <line x1={x - 6} x2={x + 6} y1={y} y2={y} className={on ? 'stroke-text' : 'stroke-edge'} strokeWidth="2" strokeLinecap="round" />
);

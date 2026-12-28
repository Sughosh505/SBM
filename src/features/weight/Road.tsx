import { clsx } from 'clsx';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { formatKg } from '@/domain/format';
import { milestones, roadShare } from '@/domain/weight';
import { MOVE } from '@/ui/springs';
import { Tick } from '@/ui/Tick';

interface Props {
  start: number;
  current: number;
  goal: number;
  /** Travels from the start to today the first time, and carries the weight along. */
  travel?: boolean;
}

/** The way from the starting weight to the goal, with a stop every 5%. */
export function Road({ start, current, goal, travel = false }: Props) {
  const to = roadShare(start, current, goal);
  const still = useReducedMotion();
  const at = useMotionValue(travel && !still ? 0 : to);
  const x = useTransform(at, (v) => `${v * 100}%`);
  const fill = useTransform(at, (v) => `${(v - 1) * 100}%`);
  // Hangs to the right of its spot at the start and to the left at the goal, so it stays on the road.
  const lean = useTransform(at, (v) => `${-v * 100}%`);
  const travelled = useRef(!travel);
  const stops = milestones(start, goal).map((kg) => ({ kg, share: roadShare(start, kg, goal) }));
  // Only how many it has passed: drawing everything again for each step of the marker made it stutter.
  const passes = useSyncExternalStore(
    useCallback((changed) => at.on('change', changed), [at]),
    () => stops.filter((s) => at.get() >= s.share - 1e-6).length,
  );

  useEffect(() => {
    if (still) {
      at.set(to);
      return;
    }
    const run = animate(at, to, travelled.current ? MOVE : { duration: 1.6, ease: 'easeInOut', delay: 0.3 });
    run.then(() => {
      travelled.current = true;
    });
    return () => run.stop();
  }, [at, to, still]);

  return (
    <div>
      <div aria-hidden className="mx-3">
        {travel && (
          <div className="overflow-x-clip pb-2">
            <motion.div style={{ x }}>
              <motion.span style={{ x: lean }} className="inline-block rounded-full bg-text px-3 py-1 font-mono text-base font-semibold whitespace-nowrap text-page">
                {formatKg(current)}
              </motion.span>
            </motion.div>
          </div>
        )}
        <div className="relative h-3 rounded-full bg-line">
          <span className="absolute inset-0 overflow-hidden rounded-full">
            <motion.span className="block size-full rounded-full bg-text" style={{ x: fill }} />
          </span>
          {stops.map(({ kg, share }, i) => {
            const passed = i < passes;
            return (
              <motion.span
                key={kg}
                initial={false}
                animate={passed ? { scale: [1, 1.6, 1.15] } : { scale: 1 }}
                transition={{ duration: 0.45 }}
                style={{ left: `${share * 100}%` }}
                className={clsx('absolute top-1/2 -mt-2.5 -ml-2.5 grid size-5 place-content-center rounded-full border-3 border-page', passed ? 'bg-steps text-steps-ink' : 'bg-edge')}
              >
                {passed && <Tick className="text-xs" />}
              </motion.span>
            );
          })}
          <span className="absolute -inset-x-4 -inset-y-2 overflow-x-clip px-4">
            <motion.span className="relative block h-full" style={{ x }}>
              <span className="absolute top-1/2 left-0 -mt-3.5 -ml-3.5 size-7 rounded-full border-4 border-page bg-text" />
            </motion.span>
          </span>
        </div>
      </div>
      <div className="mt-3 flex justify-between text-sm text-quiet">
        <span>Start {formatKg(start)}</span>
        <span>Goal {formatKg(goal)}</span>
      </div>
    </div>
  );
}

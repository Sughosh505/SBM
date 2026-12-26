import { CouchIcon, XIcon } from '@phosphor-icons/react';
import { clsx } from 'clsx';
import { motion } from 'motion/react';
import { chartTop } from '@/domain/chart';
import type { Day } from '@/domain/day';
import type { Trend } from '@/domain/stats';
import type { CheckIn } from '@/domain/types';
import { MOVE } from '@/ui/springs';
import { TONE, type Tone } from '@/ui/tone';
import { useFirstReach } from './drawn';

interface Props {
  trend: Trend;
  long: boolean;
  tone: Tone;
  height: number;
  at: number | null;
  today: Day;
  checkIn: (day: string) => CheckIn | undefined;
}

/**
 * A bar for each day or week, and the target of that very day as a dashed line, or two where it is a
 * range. Bright bars reached it. A day that is not known has a small dash and no bar.
 */
export function BarChart({ trend, long, tone, height, at, today, checkIn }: Props) {
  const { ref, plays, drawn } = useFirstReach<HTMLDivElement>(`${trend.id}-bars`);
  const top = chartTop(trend, long);
  const share = (v: number) => Math.min(1, v / top) * 100;
  return (
    <div ref={ref} className="flex pt-3" style={{ height }}>
      {trend.points.map((p, i) => {
        const lines = [p.goal.from, p.goal.to].filter((v) => v !== null);
        const Sign = trend.id === 'exercise' && !long && p.value === 0 ? (checkIn(p.day)?.exercise === 'rest' ? CouchIcon : XIcon) : null;
        return (
          <div key={i} className="relative flex-1 border-b border-line">
            {i === at && <span className="absolute inset-x-1 -top-2 bottom-0 rounded-t-bar bg-text/10" />}
            {p.value === null ? (
              p.day <= today && <span className={clsx('absolute bottom-0 left-1/2 h-0.5 w-3 -translate-x-1/2 rounded-full', i === at ? 'bg-text' : 'bg-edge')} />
            ) : Sign ? (
              <Sign weight={p.hit ? 'fill' : 'bold'} className={clsx('absolute bottom-2 left-1/2 -translate-x-1/2 text-xl', p.hit ? TONE[tone].icon : 'text-edge')} />
            ) : (
              <span className="absolute inset-y-0 left-1/2 w-5.5 -translate-x-1/2 overflow-hidden">
                <motion.span
                  data-bar={p.hit ? 'reached' : 'missed'}
                  className={clsx('absolute inset-0 overflow-hidden rounded-t-bar', p.hit ? TONE[tone].fill : TONE[tone].dim)}
                  initial={plays ? { y: '100%' } : false}
                  // None at all still shows: it was an answer.
                  animate={{ y: drawn ? `${100 - Math.max(4, share(p.value))}%` : '100%' }}
                  transition={{ ...MOVE, delay: plays ? i * 0.05 : 0 }}
                >
                  {/* Where the line crosses the bar it is cut, or light dashes would be lost on it. */}
                  {lines.map((v, k) => (
                    <motion.span key={k} className="absolute inset-0" initial={false} animate={{ y: `${share(p.value!) - share(v)}%` }} transition={MOVE}>
                      <span className="absolute inset-x-0 -top-0.5 h-1.25 bg-tile" />
                    </motion.span>
                  ))}
                </motion.span>
              </span>
            )}
            {lines.map((v, k) => (
              <motion.span key={k} data-line className="absolute inset-0" initial={false} animate={{ y: `${100 - share(v)}%` }} transition={MOVE}>
                <span className="absolute inset-x-0 top-0 border-t-[1.5px] border-dashed border-soft" />
              </motion.span>
            ))}
          </div>
        );
      })}
    </div>
  );
}

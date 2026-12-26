import { CouchIcon, XIcon } from '@phosphor-icons/react';
import { clsx } from 'clsx';
import { motion } from 'motion/react';
import type { CheckIn } from '@/domain/types';
import { chartTop } from '@/domain/chart';
import type { Day } from '@/domain/day';
import type { Trend } from '@/domain/stats';
import { MOVE } from '@/ui/springs';
import { useFirstReach } from './drawn';

interface Props {
  trend: Trend;
  long: boolean;
  height: number;
  at: number | null;
  today: Day;
  checkIn: (day: string) => CheckIn | undefined;
}

/** Exercise: how hard it was, day by day, or the number of days, week by week. */
export function ColumnChart({ trend, long, height, at, today, checkIn }: Props) {
  const { ref, plays, drawn } = useFirstReach<HTMLDivElement>('exercise-columns');
  const top = chartTop(trend, long);
  const down = (v: number) => `${(1 - v / top) * 100}%`;
  return (
    <div ref={ref} className="flex pt-3" style={{ height }}>
      {trend.points.map((p, i) => {
        const Sign = !long && p.value === 0 ? (checkIn(p.day)?.exercise === 'rest' ? CouchIcon : XIcon) : null;
        return (
          <div key={i} className="relative flex-1 border-b border-line">
            {p.value === null ? (
              p.day <= today && <span className={clsx('absolute bottom-0 left-1/2 h-0.5 w-3 -translate-x-1/2 rounded-full', i === at ? 'bg-text' : 'bg-edge')} />
            ) : Sign ? (
              <Sign weight={p.hit ? 'fill' : 'bold'} className={clsx('absolute bottom-2 left-1/2 -translate-x-1/2 text-xl', p.hit ? 'text-exercise' : 'text-edge')} />
            ) : (
              <span className="absolute inset-y-0 left-1/2 w-5.5 -translate-x-1/2 overflow-hidden">
                <motion.span
                  className={clsx('absolute inset-0 rounded-t-bar', at !== null && at !== i ? 'bg-exercise-dim' : 'bg-exercise')}
                  initial={plays ? { y: '100%' } : false}
                  animate={{ y: drawn ? down(p.value) : '100%' }}
                  transition={{ ...MOVE, delay: plays ? i * 0.05 : 0 }}
                />
              </span>
            )}
            {long && (
              <motion.span className="absolute inset-0" initial={false} animate={{ y: down(p.goal.from!) }} transition={MOVE}>
                <span className="absolute inset-x-0 top-0 border-t-[1.5px] border-dashed border-soft" />
              </motion.span>
            )}
          </div>
        );
      })}
    </div>
  );
}

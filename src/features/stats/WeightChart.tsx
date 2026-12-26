import { clsx } from 'clsx';
import { motion } from 'motion/react';
import { useState } from 'react';
import { weightLines } from '@/domain/chart';
import { diffDays } from '@/domain/day';
import { formatKg, fullDate, shortDate } from '@/domain/format';
import type { Weight } from '@/domain/types';
import { MOVE, OUT, POP } from '@/ui/springs';
import { Roll } from '@/ui/Roll';
import { Scrub } from '@/ui/Scrub';
import { useFirstReach } from './drawn';

const W = 350;
const H = 170;
/** Where the weights begin, right of the kilos, and end. */
const LEFT = 46;
const RIGHT = W - 22;
const HEAD = 12;
const GROUND = H - 12;
const DRAW = 1.1;
/** With more weigh-ins than this the line alone is easier to read. */
const DOTS = 20;

/** Every weigh-in at its own date. It does not start at zero, so the kilos stand next to the lines. */
export function WeightChart({ weights, stop }: { weights: Weight[]; stop: number | null }) {
  const [at, setAt] = useState<number | null>(null);
  const { ref, plays, drawn } = useFirstReach<SVGSVGElement>('weight');
  const days = weights.toSorted((a, b) => (a.day < b.day ? -1 : 1));
  const first = days[0]!;
  const last = days.at(-1)!;
  const span = diffDays(first.day, last.day);
  const x = (w: Weight) => (span ? LEFT + 8 + (diffDays(first.day, w.day) / span) * (RIGHT - LEFT - 8) : (LEFT + RIGHT) / 2);
  const lines = weightLines([...days.map((w) => w.kg), ...(stop === null ? [] : [stop])]);
  const low = lines[0]!;
  const y = (kg: number) => GROUND - ((kg - low) / (lines.at(-1)! - low)) * (GROUND - HEAD);

  const read = days[at ?? days.length - 1]!;
  const line = days.map((w, i) => `${i ? 'L' : 'M'}${x(w).toFixed(1)} ${y(w.kg).toFixed(1)}`).join('');
  const later = plays ? DRAW * 0.8 : 0;

  return (
    <section aria-labelledby="weights" className="relative rounded-tile bg-tile pt-4 pb-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 px-5">
        <h2 id="weights" className="text-lg leading-tight font-semibold tracking-tight">
          Weigh-ins
        </h2>
        <p className="ml-auto flex items-baseline gap-1.5 text-sm text-quiet">
          <Roll text={formatKg(read.kg)} still className="text-2xl font-semibold text-text" />
          kg
        </p>
        <p className="w-full text-sm text-quiet">{fullDate(read.day)}</p>
      </div>
      <Scrub
        label="Weight, by weigh-in"
        valueText={`${formatKg(read.kg)} kg, ${fullDate(read.day)}`}
        places={days.map((w) => x(w) / W)}
        at={at}
        onAt={setAt}
        className="mt-2"
      >
        <div className="relative">
          <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="block w-full" fill="none">
            {lines.map((kg) => (
              <line key={kg} x1={LEFT} x2={RIGHT} y1={y(kg)} y2={y(kg)} className="stroke-line" strokeWidth="1.5" />
            ))}
            {stop !== null && <line x1={LEFT} x2={RIGHT} y1={y(stop)} y2={y(stop)} className="stroke-soft" strokeWidth="1.5" strokeDasharray="5 5" />}
            {at !== null && <line x1={x(read)} x2={x(read)} y1={HEAD - 6} y2={GROUND} className="stroke-edge" strokeWidth="1.5" />}
            <motion.path
              d={line}
              className="stroke-text"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={plays ? { pathLength: 0, opacity: 0 } : false}
              animate={drawn ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
              transition={{ duration: plays ? DRAW : 0, ease: 'easeInOut', opacity: { duration: 0 } }}
            />
            {days.length <= DOTS && (
              <motion.g initial={plays ? { opacity: 0 } : false} animate={{ opacity: drawn ? 1 : 0 }} transition={{ duration: 0.3, ease: OUT, delay: later }}>
                {days.map((w) => (
                  <circle key={w.day} cx={x(w)} cy={y(w.kg)} r="4" className="fill-text" />
                ))}
              </motion.g>
            )}
            <motion.g initial={false} animate={{ x: x(read), y: y(read.kg) }} transition={MOVE}>
              <motion.circle r="7" className="fill-tile stroke-text" strokeWidth="3" initial={plays ? { scale: 0 } : false} animate={{ scale: drawn ? 1 : 0 }} transition={{ ...POP, delay: later }} />
            </motion.g>
          </svg>
          {lines.map((kg) => (
            <span key={kg} style={{ top: `${(y(kg) / H) * 100}%`, width: `${((LEFT - 8) / W) * 100}%` }} className="absolute left-0 -translate-y-1/2 text-right font-mono text-xs leading-none text-quiet">
              {kg}
            </span>
          ))}
        </div>
        <p className={clsx('flex gap-3 pt-1 pr-5 pb-2 text-sm text-quiet', span ? 'justify-between' : 'justify-center')} style={{ paddingLeft: `${(LEFT / W) * 100}%` }}>
          <span>{shortDate(first.day)}</span>
          {span > 0 && <span>{shortDate(last.day)}</span>}
        </p>
      </Scrub>
      <div className="px-5">
        {stop !== null && <p className="text-sm text-quiet">The dashed line is your next stop, {formatKg(stop)}&nbsp;kg.</p>}
        {days.length === 1 && <p className="text-soft">Your first weigh-in. The line starts with the second one.</p>}
      </div>
      <div className="sr-only">
        <table>
          <caption>Every weigh-in</caption>
          <tbody>
            {days.map((w) => (
              <tr key={w.day}>
                <th scope="row">{fullDate(w.day)}</th>
                <td>{formatKg(w.kg)} kg</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

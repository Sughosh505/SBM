import { clsx } from 'clsx';
import { motion } from 'motion/react';
import { useState } from 'react';
import { WEIGHT_BARS, weightLines } from '@/domain/chart';
import { formatKg, fullDate, shortDate } from '@/domain/format';
import type { Weight } from '@/domain/types';
import { MOVE } from '@/ui/springs';
import { Roll } from '@/ui/Roll';
import { Scrub } from '@/ui/Scrub';
import { useFirstReach } from './drawn';

const H = 170;
/** Where the bars begin, right of the kilos. */
const LEFT = 13;

/** Each weigh-in as a bar. They do not start at zero, so the kilos stand next to the lines. */
export function WeightChart({ weights, stop }: { weights: Weight[]; stop: number | null }) {
  const [at, setAt] = useState<number | null>(null);
  const { ref, plays, drawn } = useFirstReach<HTMLDivElement>('weight');
  const all = weights.toSorted((a, b) => (a.day < b.day ? -1 : 1));
  const days = all.slice(-WEIGHT_BARS);
  const first = days[0]!;
  const last = days.at(-1)!;
  const lines = weightLines([...days.map((w) => w.kg), ...(stop === null ? [] : [stop])]);
  // Half a step of ground under the lowest line, so even the lightest weight has a bar.
  const low = lines[0]! - (lines[1]! - lines[0]!) / 2;
  const share = (kg: number) => ((kg - low) / (lines.at(-1)! - low)) * 100;
  const read = days[at ?? days.length - 1]!;

  return (
    <section aria-labelledby="weights" className="relative rounded-tile glass pt-4 pb-4">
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
        places={days.map((_, i) => (LEFT + ((i + 0.5) / days.length) * (95 - LEFT)) / 100)}
        at={at}
        onAt={setAt}
        className="mt-2"
      >
        <div ref={ref} className="relative mt-5" style={{ height: H }}>
          {lines.map((kg) => (
            <span key={kg} style={{ bottom: `${share(kg)}%`, left: `${LEFT}%` }} className="absolute right-[5%] border-t border-line">
              <span className="absolute right-full mr-2 -translate-y-1/2 font-mono text-xs leading-none text-quiet">{kg}</span>
            </span>
          ))}
          <div className="absolute inset-y-0 right-[5%] flex border-b border-line" style={{ left: `${LEFT}%` }}>
            {days.map((w, i) => (
              <span key={w.day} className="relative flex-1">
                <span className="absolute inset-y-0 left-1/2 w-5.5 max-w-3/4 -translate-x-1/2 overflow-hidden">
                  <motion.span
                    data-bar={w === read ? 'read' : 'other'}
                    className={clsx('absolute inset-0 rounded-t-bar', w === read ? 'bg-text' : 'bg-edge')}
                    initial={plays ? { y: '100%' } : false}
                    animate={{ y: drawn ? `${100 - share(w.kg)}%` : '100%' }}
                    transition={{ ...MOVE, delay: plays ? i * 0.05 : 0 }}
                  >
                    {stop !== null && <span className="absolute inset-x-0 -mt-0.5 h-1.25 bg-tile" style={{ top: `${share(w.kg) - share(stop)}%` }} />}
                  </motion.span>
                </span>
              </span>
            ))}
          </div>
          {stop !== null && <span style={{ bottom: `${share(stop)}%`, left: `${LEFT}%` }} className="absolute right-[5%] border-t-[1.5px] border-dashed border-soft" />}
        </div>
        <p className={clsx('flex gap-3 pt-1.5 pr-[5%] pb-2 text-sm text-quiet', days.length > 1 ? 'justify-between' : 'justify-center')} style={{ paddingLeft: `${LEFT}%` }}>
          <span>{shortDate(first.day)}</span>
          {days.length > 1 && <span>{shortDate(last.day)}</span>}
        </p>
      </Scrub>
      <div className="px-5">
        {stop !== null && <p className="text-sm text-quiet">The dashed line is your next stop, {formatKg(stop)}&nbsp;kg.</p>}
        {days.length === 1 && <p className="text-soft">Your first weigh-in. The next one stands beside it.</p>}
        <p className="text-sm text-quiet">
          {all.length > days.length && `Your last ${WEIGHT_BARS} weigh-ins. `}The bars do not start at zero, so small changes can be seen.
        </p>
      </div>
      <div className="sr-only">
        <table>
          <caption>Every weigh-in</caption>
          <tbody>
            {all.map((w) => (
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

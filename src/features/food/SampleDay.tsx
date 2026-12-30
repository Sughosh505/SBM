import { clsx } from 'clsx';
import { motion } from 'motion/react';
import { useState } from 'react';
import { formatNumber } from '@/domain/format';
import { SAMPLE_DAY, sampleTotals, type SampleMeal } from '@/domain/guide';
import { tap } from '@/native/haptics';
import { MOVE } from '@/ui/springs';

type Counted = keyof ReturnType<typeof sampleTotals>;
const ROWS: { key: Counted; name: string }[] = [
  { key: 'protein', name: 'Protein' },
  { key: 'fiber', name: 'Fiber' },
  { key: 'starch', name: 'Starch' },
  { key: 'fun', name: 'Fun' },
  { key: 'milk', name: 'Milk' },
  { key: 'water', name: 'Water' },
];
const TOTAL = sampleTotals();
const share = (meal: SampleMeal, key: Counted) => meal.items.reduce((sum, item) => sum + (item.servings[key] ?? 0), 0);
const adds = (meal: SampleMeal) =>
  ROWS.flatMap(({ key, name }) => {
    const n = share(meal, key);
    return n ? `${formatNumber(n)} ${key === 'water' ? 'litres of water' : name.toLowerCase()}` : [];
  }).join(', ');

/** Tap a meal and its part of every goal lights up. */
export function SampleDay() {
  const [at, setAt] = useState(0);
  return (
    <section aria-labelledby="sample" className="mt-9">
      <h2 id="sample" className="relative z-2 text-xl leading-tight font-semibold tracking-tight">
        A sample day
      </h2>
      <p className="relative z-2 mt-1.5 text-soft">Tap a meal to see what it adds. Together they reach the standard goals.</p>

      {/* Stays in sight while the meals scroll by, and hides them once they have passed. */}
      <div className="sticky top-(--edge-top) z-1 mt-4 before:absolute before:-inset-x-5 before:-top-(--edge-top) before:-bottom-2.5 before:bg-page">
        <dl className="relative grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1.5 rounded-tile glass px-5 py-4 text-sm">
          {ROWS.map(({ key, name }) => (
            <div key={key} className="col-span-full grid grid-cols-subgrid items-center">
              <dt className="text-soft">{name}</dt>
              <dd aria-hidden className="flex gap-0.5">
                {SAMPLE_DAY.map((meal, i) => {
                  const part = share(meal, key);
                  return part ? (
                    <span key={meal.name} className="relative h-2 overflow-hidden rounded-bar bg-edge/50" style={{ flexGrow: part, flexBasis: 0 }}>
                      <motion.span
                        className="absolute inset-0 origin-left rounded-bar bg-food"
                        initial={false}
                        animate={{ scaleX: i === at ? 1 : 0, opacity: i === at ? 1 : 0 }}
                        transition={{ ...MOVE, opacity: { duration: 0.12 } }}
                      />
                    </span>
                  ) : null;
                })}
              </dd>
              <dd className="text-right font-mono text-sm font-medium tracking-tight">
                {formatNumber(TOTAL[key])}
                {key === 'water' && ' L'}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <ul className="mt-2.5 flex flex-col gap-2.5">
        {SAMPLE_DAY.map((meal, i) => (
          <li key={meal.name}>
            <button
              type="button"
              aria-pressed={i === at}
              onClick={() => {
                tap();
                setAt(i);
              }}
              className={clsx('press block w-full rounded-tile glass px-5 py-4 text-left', i === at && 'ring-2 ring-food ring-inset')}
            >
              <span className="block font-semibold">{meal.name}</span>
              {meal.items.map((item) => (
                <span key={item.food} className="mt-0.5 block text-soft">
                  {item.food}
                </span>
              ))}
              <span className="mt-1.5 block text-sm text-quiet">Adds {adds(meal)}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

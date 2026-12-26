import { clsx } from 'clsx';
import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { useEffect, useId } from 'react';
import { BMI_RANGES, bmiIndex, bmiShare, bmiSide, kilosText, type BmiRange } from '@/domain/bmi';
import { formatNumber } from '@/domain/format';
import { FILL } from '@/ui/springs';
import { useFirstReach } from './drawn';

const W = 350;
const CX = W / 2;
const CY = 176;
const OUTER = 158;
const INNER = 98;
/** The range someone is in stands out by this much. */
const OUT = 8;
/** Between two ranges, in degrees. */
const GAP = 0.7;
const SHORT: Record<BmiRange, [string, string]> = {
  under: ['Underweight', '< 18.5'],
  normal: ['Normal', '18.5–24.9'],
  over: ['Overweight', '25–29.9'],
  obese: ['Obese', '30–39.9'],
  severe: ['Severe', '40+'],
};
const FILLS: Record<BmiRange, { area: string; mark: string }> = {
  under: { area: 'fill-sleep', mark: 'bg-sleep' },
  normal: { area: 'fill-steps', mark: 'bg-steps' },
  over: { area: 'fill-food', mark: 'bg-food' },
  obese: { area: 'fill-warm', mark: 'bg-warm' },
  severe: { area: 'fill-fault', mark: 'bg-fault' },
};

/** A spot on the half circle: 0 is its left end, 180 its right one. */
const spot = (degrees: number, radius: number) => {
  const a = ((180 - degrees) * Math.PI) / 180;
  return `${(CX + radius * Math.cos(a)).toFixed(2)} ${(CY - radius * Math.sin(a)).toFixed(2)}`;
};
const arc = (from: number, to: number, r: number, back = false) => `A${r} ${r} 0 0 ${back ? 0 : 1} ${spot(back ? from : to, r)}`;
const slice = (from: number, to: number, outer: number) => `M${spot(from, outer)}${arc(from, to, outer)}L${spot(to, INNER)}${arc(from, to, INNER, true)}Z`;

/** Weight for this height: the scale with its five ranges, which one it is, and what that says. */
export function Bmi({ value, kg, heightCm }: { value: number; kg: number; heightCm: number }) {
  const mine = bmiIndex(value);
  const range = BMI_RANGES[mine]!;
  return (
    <section aria-labelledby="bmi" className="rounded-tile glass px-5 pt-4 pb-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 id="bmi" className="text-lg leading-tight font-semibold tracking-tight">
          BMI
        </h2>
        <p className="text-sm text-quiet">
          For {formatNumber(heightCm)}&nbsp;cm and {formatNumber(kg)}&nbsp;kg
        </p>
      </div>
      <Meter value={value} mine={mine} />
      <p className="figure text-center text-4xl leading-tight font-semibold">{formatNumber(value)}</p>
      <p className="text-center text-xl leading-tight font-semibold tracking-tight">{range.name}</p>
      <p className="mx-auto mt-1 max-w-72 text-center text-soft">{bmiSide(value, kg, heightCm)}</p>

      <h3 className="mt-5 font-semibold">At your height</h3>
      <ul className="mt-1">
        {BMI_RANGES.map((r, i) => (
          <li key={r.id} aria-current={i === mine || undefined} className={clsx('-mx-3 flex items-center gap-3 rounded-field px-3 py-2', i === mine && 'bg-raised')}>
            <span aria-hidden className={clsx('size-3 shrink-0 rounded-full', FILLS[r.id].mark)} />
            <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3">
              <span className={clsx(i === mine && 'font-semibold')}>{r.name}</span>
              <span className="text-soft">{kilosText(i, heightCm)}</span>
              <span className="w-full text-sm text-quiet">BMI {r.text}</span>
            </span>
          </li>
        ))}
      </ul>

      <h3 className="mt-4 font-semibold">What it means</h3>
      <p className="mt-1 text-soft">
        BMI compares your weight with your height: kilos divided by metres, twice. For most adults the normal range goes with the lowest risk of heart disease and diabetes.
      </p>
      <p className="mt-2 text-soft">It cannot tell muscle from fat, or see where the fat is. Take it as a rough guide, next to how you feel and what a doctor says.</p>
      <p className="mt-2 text-sm text-quiet">For many people with Asian roots the risk rises earlier, from about 23.</p>
    </section>
  );
}

function Meter({ value, mine }: { value: number; mine: number }) {
  const id = useId();
  const { ref, plays, drawn, still } = useFirstReach<SVGSVGElement>('bmi');
  const to = bmiShare(value) * 180;
  const turn = useMotionValue(plays ? 0 : to);
  useEffect(() => {
    if (!drawn) return;
    if (still) {
      turn.set(to);
      return;
    }
    const run = animate(turn, to, FILL);
    return () => run.stop();
  }, [drawn, still, to, turn]);
  const needle = useTransform(turn, (d) => `M${spot(d - 90, 7)}L${spot(d, INNER + 4)}L${spot(d + 90, 7)}Z`);
  const wide = 180 / BMI_RANGES.length;
  return (
    <svg ref={ref} viewBox={`0 0 ${W} ${CY + 16}`} className="mt-3 block w-full" aria-hidden>
      {BMI_RANGES.map((r, i) => {
        const [from, end] = [i * wide, (i + 1) * wide];
        return (
          <g key={r.id}>
            <path d={slice(from + GAP, end - GAP, OUTER + (i === mine ? OUT : 0))} className={FILLS[r.id].area} opacity={i === mine ? 1 : 0.8} />
            {SHORT[r.id].map((text, k) => {
              const radius = k ? 113 : 135;
              return (
                <g key={text}>
                  <path id={`${id}${r.id}${k}`} d={`M${spot(from, radius)}${arc(from, end, radius)}`} fill="none" />
                  <text className={clsx('fill-page text-[13px]', k ? 'font-medium tabular-nums tracking-tight' : 'font-semibold tracking-tight')}>
                    <textPath href={`#${id}${r.id}${k}`} startOffset="50%" textAnchor="middle">
                      {text}
                    </textPath>
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}
      <motion.path d={needle} className="fill-text stroke-page" strokeWidth="2.5" strokeLinejoin="round" paintOrder="stroke" />
      <circle cx={CX} cy={CY} r="11" className="fill-text" />
      <circle cx={CX} cy={CY} r="4.5" className="fill-page" />
    </svg>
  );
}

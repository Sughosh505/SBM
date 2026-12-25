import { CheckIcon } from '@phosphor-icons/react';
import { clsx } from 'clsx';
import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { tap } from '@/native/haptics';

export interface Choice {
  value: string;
  label: string;
  note?: string;
  icon: ReactNode;
}

interface Props {
  name: string;
  legend: string;
  choices: Choice[];
  value: string | undefined;
  onChange: (value: string) => void;
}

/** Big cards, one of which can be picked. The mint fill slides to the picked one. */
export function Choices({ name, legend, choices, value, onChange }: Props) {
  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className="sr-only">{legend}</legend>
      {choices.map((c, i) => {
        const on = c.value === value;
        return (
          <motion.label
            key={c.value}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 34, delay: 0.035 * i }}
            whileTap={{ scale: 0.98 }}
            className="relative flex min-h-21 cursor-pointer items-center gap-5 rounded-tile bg-tile px-6 py-4 outline-offset-3 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-text"
          >
            <input
              type="radio"
              name={name}
              value={c.value}
              checked={on}
              onChange={() => {
                tap();
                onChange(c.value);
              }}
              // As large as the card, so exploring by touch with a screen reader finds it.
              className="absolute inset-0 z-1 size-full cursor-pointer appearance-none opacity-0"
            />
            {on && (
              <motion.span
                layoutId={`picked-${name}`}
                transition={{ type: 'spring', stiffness: 480, damping: 40 }}
                className="absolute inset-0 rounded-tile bg-steps"
              />
            )}
            <span aria-hidden className={clsx('relative text-3xl', on ? 'text-steps-ink' : 'text-quiet')}>
              {c.icon}
            </span>
            <span className="relative flex-1">
              <span className={clsx('block text-xl font-semibold tracking-tight', on && 'text-steps-ink')}>{c.label}</span>
              {c.note && <span className={clsx('block text-sm', on ? 'text-steps-ink' : 'text-quiet')}>{c.note}</span>}
            </span>
            {on && (
              <motion.span
                aria-hidden
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 520, damping: 22 }}
                className="relative text-2xl text-steps-ink"
              >
                <CheckIcon weight="bold" />
              </motion.span>
            )}
          </motion.label>
        );
      })}
    </fieldset>
  );
}

/** Rising bars, some of them lit: how hard, or how long. */
export function Meter({ lit, of }: { lit: number; of: number }) {
  const width = 24 / (of * 1.6 - 0.6);
  return (
    <svg viewBox="0 0 24 24" className="size-[1em]" aria-hidden>
      {Array.from({ length: of }, (_, i) => {
        const h = 7 + (i * 15) / Math.max(1, of - 1);
        return <rect key={i} x={i * width * 1.6} y={23 - h} width={width} height={h} rx={1.6} fill="currentColor" opacity={i < lit ? 1 : 0.28} />;
      })}
    </svg>
  );
}

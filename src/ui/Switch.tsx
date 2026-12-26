import { clsx } from 'clsx';
import { motion } from 'motion/react';
import { tap } from '@/native/haptics';
import { SNAP } from './springs';

/** On or off. The knob slides, and the track fills with mint. */
export function Switch({ on, label, onChange }: { on: boolean; label: string; onChange: (on: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => {
        tap();
        onChange(!on);
      }}
      className="grid h-14 w-18 shrink-0 place-content-center rounded-full focus-visible:-outline-offset-2"
    >
      <span className={clsx('relative flex h-9 w-16 items-center overflow-hidden rounded-full border-2 p-0.5', on ? 'border-steps' : 'border-edge')}>
        <motion.span className="absolute inset-0 bg-steps" initial={false} animate={{ opacity: on ? 1 : 0 }} transition={{ duration: 0.18 }} />
        <motion.span initial={false} animate={{ x: on ? 28 : 0 }} transition={SNAP} className={clsx('relative size-7 rounded-full', on ? 'bg-steps-ink' : 'bg-soft')} />
      </span>
    </button>
  );
}

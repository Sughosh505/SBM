import { clsx } from 'clsx';
import { motion, useReducedMotion } from 'motion/react';
import { OUT } from './springs';

/** A tick that draws itself, or with `still` one that is simply there. */
export function Tick({ className, delay = 0, still = false }: { className?: string; delay?: number; still?: boolean }) {
  const calm = useReducedMotion();
  return (
    <svg viewBox="0 0 24 24" className={clsx('size-[1em]', className)} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <motion.path
        d="M4.5 12.5 9.8 17.8 19.5 7"
        initial={still || calm ? false : { pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        // Its round end would show as a dot while it waits.
        transition={{ duration: 0.35, ease: OUT, delay, opacity: { duration: 0.01, delay } }}
      />
    </svg>
  );
}

import { clsx } from 'clsx';
import { motion } from 'motion/react';
import { OUT } from './springs';

/** A tick that draws itself. */
export function Tick({ className, delay = 0 }: { className?: string; delay?: number }) {
  return (
    <svg viewBox="0 0 24 24" className={clsx('size-[1em]', className)} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <motion.path d="M4.5 12.5 9.8 17.8 19.5 7" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35, ease: OUT, delay }} />
    </svg>
  );
}

import { clsx } from 'clsx';
import { motion } from 'motion/react';
import { FILL } from './springs';

const DIGITS = [...'0123456789'];

/** A number whose digits each roll to their new value. Screen readers get the number itself. */
export function Roll({ text, className, delay = 0, still = false }: { text: string; className?: string; delay?: number; still?: boolean }) {
  return (
    <span className={clsx('figure inline-flex leading-none whitespace-pre', className)}>
      <span className="sr-only">{text}</span>
      {[...text].map((c, i) =>
        /\d/.test(c) ? (
          // Counted from the right, so a new digit in front leaves the others where they are.
          <span key={text.length - i} aria-hidden className="relative leading-[1.1]">
            {/* Keeps the width and the baseline. What clips has no baseline of its own. */}
            <span className="invisible">0</span>
            <span className="absolute inset-0 overflow-hidden">
              <motion.span
                className="block"
                initial={still ? false : { y: '0%' }}
                animate={{ y: `${-10 * Number(c)}%` }}
                transition={{ ...FILL, delay: delay + i * 0.04 }}
              >
                {DIGITS.map((n) => (
                  <span key={n} className="block h-[1.1em]">
                    {n}
                  </span>
                ))}
              </motion.span>
            </span>
          </span>
        ) : (
          <span key={text.length - i} aria-hidden className="leading-[1.1]">
            {c}
          </span>
        ),
      )}
    </span>
  );
}

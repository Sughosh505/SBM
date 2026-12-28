import { clsx } from 'clsx';
import type { CSSProperties } from 'react';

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
              <span className="digits" data-fresh={still ? undefined : ''} style={{ '--digit': c, transitionDelay: `${delay + i * 0.04}s` } as CSSProperties} />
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

import { animate, useReducedMotion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { OUT } from './springs';

/** A number that runs up to its value. Screen readers get the final one at once. */
export function CountUp({ to, format = String, className }: { to: number; format?: (n: number) => string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);
  const still = useReducedMotion();
  useEffect(() => {
    const write = (n: number) => {
      shown.current = n;
      if (ref.current) ref.current.textContent = format(Math.round(n));
    };
    if (still) {
      write(to);
      return;
    }
    const run = animate(shown.current, to, { duration: 0.9, ease: OUT, onUpdate: write });
    return () => run.stop();
  }, [to, still, format]);
  return (
    <span className={className}>
      <span ref={ref} aria-hidden>
        {format(still ? to : 0)}
      </span>
      <span className="sr-only">{format(to)}</span>
    </span>
  );
}

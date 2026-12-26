import { useInView, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

const seen = new Set<string>();
/** For the page with every motion, where each can be played again. */
export const drawAgain = () => seen.clear();

/**
 * Each chart draws itself once, when it is first reached. After that, and without motion, it is
 * simply there.
 */
export function useFirstReach<T extends Element>(name: string) {
  const ref = useRef<T>(null);
  const reached = useInView(ref, { once: true, amount: 0.4 });
  const still = Boolean(useReducedMotion());
  const [fresh] = useState(() => !seen.has(name));
  useEffect(() => {
    if (reached) seen.add(name);
  }, [reached, name]);
  const plays = fresh && !still;
  /** `drawn` is false only while it waits to be reached. */
  return { ref, plays, drawn: !plays || reached, still };
}

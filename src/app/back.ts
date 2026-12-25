import { useEffect, useRef } from 'react';

type Handler = () => void;
const stack: Handler[] = [];

/**
 * What Android's back gesture does while this part is on screen. The part that appeared last goes
 * first, so an open sheet closes before the page under it leaves.
 */
export function useBack(handler: Handler, active = true) {
  const latest = useRef(handler);
  useEffect(() => {
    latest.current = handler;
  });
  useEffect(() => {
    if (!active) return;
    const run = () => latest.current();
    stack.push(run);
    return () => {
      stack.splice(stack.indexOf(run), 1);
    };
  }, [active]);
}

/** Runs the top handler. False when nothing on screen wants the gesture. */
export function goBack(): boolean {
  const top = stack.at(-1);
  top?.();
  return Boolean(top);
}

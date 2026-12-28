import type { NavigateOptions } from 'react-router';

/**
 * "Start check-in" grows into the first question, and closing the check-in shrinks it back (see
 * app.css). `from` is the colour of the button. Without that browser feature the page simply changes.
 */
export function grow(way: 'in' | 'out', from: 'steps' | 'tile'): NavigateOptions {
  const { dataset, style } = document.documentElement;
  dataset.grow = way;
  style.setProperty('--grow-from', `var(--color-${from})`);
  return { viewTransition: true, flushSync: true };
}
/** Goes on the button and on the page it grows into. */
export const GROWS = { viewTransitionName: 'check-in' } as const;

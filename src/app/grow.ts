import { spring } from 'motion';
import type { NavigateOptions } from 'react-router';
import { MOVE } from '@/ui/springs';

// The browser draws this one, so the spring is handed to it as a time and a curve.
const [, time, curve] = /^(\S+) (.+)$/.exec(spring({ ...MOVE, keyframes: [0, 1] }).toString())!;

/**
 * "Start check-in" grows into the first question, and closing the check-in shrinks it back (see
 * app.css). `from` is the colour of the button. Without that browser feature the page simply changes.
 */
export function grow(way: 'in' | 'out', from: 'steps' | 'tile'): NavigateOptions {
  const { dataset, style } = document.documentElement;
  dataset.grow = way;
  style.setProperty('--grow-time', time!);
  style.setProperty('--grow-curve', curve!);
  style.setProperty('--grow-from', `var(--color-${from})`);
  return { viewTransition: true, flushSync: true };
}
/** Goes on the button and on the page it grows into. */
export const GROWS = { viewTransitionName: 'check-in' } as const;

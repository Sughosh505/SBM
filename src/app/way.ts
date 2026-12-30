import { createContext, useContext, useState } from 'react';
import type { Day } from '@/domain/day';

/** 1 comes in from the right, -1 from the left, 0 is simply there. */
export type Way = 1 | -1 | 0;

const TABS = ['/', '/meals', '/food', '/stats', '/profile'];
const OVER = ['/weigh-in', '/profile/goals', '/profile/reminders', '/profile/watch', '/profile/help'];

/**
 * Which way a page comes in: tabs in the order of the bar, a page opened from a tab from the right, and
 * the tab under it from the left. The check-in grows out of its button instead, so it has no way.
 */
export function pageWay(from: string, to: string): Way {
  const place = (path: string) => (OVER.includes(path) ? TABS.length : TABS.indexOf(path));
  const [a, b] = [place(from), place(to)];
  if (a < 0 || b < 0 || a === b) return 0;
  return b > a ? 1 : -1;
}

/** Time runs from left to right: an earlier day comes in from the left. */
export const timeWay = (from: Day, to: Day): Way => (to > from ? 1 : -1);

/** Which way `value` last went. 0 until it changes for the first time. */
export function useWay<T>(value: T, way: (from: T, to: T) => Way): Way {
  const [last, setLast] = useState<{ value: T; way: Way }>({ value, way: 0 });
  if (value !== last.value) setLast({ value, way: way(last.value, value) });
  return last.way;
}

export const PageWay = createContext<Way>(0);
export const usePageWay = (): Way => useContext(PageWay);

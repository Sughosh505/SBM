import type { Goal, Point, Trend } from './stats';

/** The highest value a chart has room for. It always starts at zero, so a bar never exaggerates. */
export function chartTop({ id, points }: Trend, long = false): number {
  if (id === 'score' || id === 'food') return 100;
  if (id === 'hunger') return 3;
  if (id === 'exercise') return long ? 7 : 3;
  const most = Math.max(...points.map((p) => Math.max(p.value ?? 0, (p.goal.from ?? 0) * 1.25, (p.goal.to ?? 0) * (p.goal.from === null ? 1.25 : 1))));
  return most * 1.05 || 1;
}

/** Neighbours with the same goal, so each needs only one line. */
export function goalRuns(points: readonly Point[]): { goal: Goal; first: number; days: number }[] {
  const out: { goal: Goal; first: number; days: number }[] = [];
  points.forEach(({ goal }, first) => {
    const last = out.at(-1);
    if (last && last.goal.from === goal.from && last.goal.to === goal.to) last.days++;
    else out.push({ goal, first, days: 1 });
  });
  return out;
}

const STEPS = [1, 2, 5, 10, 20, 50];

/** The lines behind the weight chart: whole kilos, at most five of them, with every weight in between. */
export function weightLines(kgs: readonly number[]): number[] {
  const low = Math.min(...kgs);
  const high = Math.max(...kgs);
  for (const step of STEPS) {
    let from = Math.floor(low / step);
    let to = Math.ceil(high / step);
    if (from === to) {
      from--;
      to++;
    }
    if (to - from < 5) return Array.from({ length: to - from + 1 }, (_, i) => (from + i) * step);
  }
  return [Math.floor(low), Math.ceil(high)];
}

/** The place nearest to where a finger is, both from 0 to 1. */
export const nearest = (places: readonly number[], at: number): number =>
  places.reduce((best, p, i) => (Math.abs(p - at) < Math.abs(places[best]! - at) ? i : best), 0);

/** At most this many weigh-ins get a bar, so each can still be told from the next. */
export const WEIGHT_BARS = 16;

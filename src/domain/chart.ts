import type { Trend } from './stats';

/** The highest value a chart has room for. It always starts at zero, so a line never exaggerates. */
export function chartTop({ id, points }: Trend, long = false): number {
  if (id === 'score' || id === 'food') return 100;
  if (id === 'hunger') return 3;
  if (id === 'exercise') return long ? 7 : 3;
  const most = Math.max(...points.map((p) => Math.max(p.value ?? 0, (p.goal.from ?? 0) * 1.25, p.goal.to ?? 0)));
  return most * 1.05 || 1;
}

/** Neighbours that are both known, as [first, last] places. What lies between two of them is a gap. */
export function runs(known: readonly boolean[]): [number, number][] {
  const out: [number, number][] = [];
  known.forEach((on, i) => {
    if (!on) return;
    const last = out.at(-1);
    if (last && last[1] === i - 1) last[1] = i;
    else out.push([i, i]);
  });
  return out;
}

export type Spot = readonly [x: number, y: number];

const n = (v: number) => Math.round(v * 100) / 100;

/** A soft line through every spot. It is flat at each one, so it never rises above what was measured. */
export const curve = (spots: readonly Spot[]): string =>
  spots.reduce((d, [x, y], i) => {
    const before = spots[i - 1];
    if (!before) return `M${n(x)} ${n(y)}`;
    const mid = n((before[0] + x) / 2);
    return `${d}C${mid} ${n(before[1])} ${mid} ${n(y)} ${n(x)} ${n(y)}`;
  }, '');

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

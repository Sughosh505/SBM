import { weekStart, type Day } from './day';
import { goalsOn, longestStreak, totalStars, type History } from './history';

export interface Badge {
  id: string;
  name: string;
  how: string;
  earned: boolean;
  /** 0 to 1. */
  progress: number;
  /** The same in words: "3 of 7", or "64%". */
  soFar: string;
}

export function badges(h: History, today: Day): Badge[] {
  const results = [...h.results.values()];
  const weeks = new Map<Day, { sleep: number; steps: number }>();
  for (const c of h.checkIns) {
    const monday = weekStart(c.day);
    const w = weeks.get(monday) ?? { sleep: 0, steps: 0 };
    if (h.results.get(c.day)!.stars.sleep) w.sleep++;
    w.steps += c.steps / (c.targets.steps * 7);
    weeks.set(monday, w);
  }
  // The week's total also has what the watch saw on days without a check-in, as on Home.
  for (const { day, steps } of h.health.values()) {
    if (steps === null || h.byDay.has(day)) continue;
    const monday = weekStart(day);
    const w = weeks.get(monday) ?? { sleep: 0, steps: 0 };
    w.steps += steps / (goalsOn(h, day, today).steps * 7);
    weeks.set(monday, w);
  }
  const best = (ns: number[]) => Math.max(0, ...ns);
  const run = longestStreak(h);

  const make = (id: string, name: string, how: string, value: number, need: number): Badge => ({
    id,
    name,
    how,
    // A hair of tolerance, because seven sevenths can add up to 0.9999999.
    earned: value >= need - 1e-9,
    progress: Math.min(1, value / need),
    // Rounded down, so 99.6% never reads as done.
    soFar: id === 'walker' ? `${Math.floor(Math.min(1, value) * 100 + 1e-6)}%` : `${Math.min(value, need)} of ${need}`,
  });
  return [
    make('first', 'First check-in', 'Finish your first check-in', results.length, 1),
    make('week', '7 in a row', 'Check in 7 days in a row', run, 7),
    make('month', '30 in a row', 'Check in 30 days in a row', run, 30),
    make('perfect', 'Perfect day', 'Get all four stars in a day', best(results.map((r) => r.starCount)), 4),
    make('plate', 'Full plate', 'Score 100 food points in a day', best(results.map((r) => r.food)), 100),
    make('rested', 'Well rested', 'Get the sleep star on 5 days of a week', best([...weeks.values()].map((w) => w.sleep)), 5),
    make('walker', 'Week of walking', 'Reach your weekly steps goal', best([...weeks.values()].map((w) => w.steps)), 1),
    make('hundred', '100 stars', 'Collect 100 stars', totalStars(h), 100),
  ];
}

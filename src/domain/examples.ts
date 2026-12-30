import { addDays, type Day } from './day';
import { perfect } from './testing';
import type { CheckIn, HealthDay, Weight } from './types';

export interface Examples {
  checkIns: CheckIn[];
  health: HealthDay[];
  weights: Weight[];
  firstDay: Day;
}

/** Believable answers for some weeks up to yesterday, the same every time. */
export function someWeeks(today: Day, weeks = 7): Examples {
  const days = weeks * 7;
  const wave = (i: number, speed: number, shift: number) => Math.sin(i * speed + shift);
  const half = (n: number) => Math.max(0, Math.round(n * 2) / 2);
  const checkIns: CheckIn[] = [];
  const health: HealthDay[] = [];
  for (let i = days; i >= 1; i--) {
    const d = addDays(today, -i);
    const steps = Math.round(10_800 + wave(i, 1.7, 0.4) * 2_900 + (days - i) * 25);
    const sleepMinutes = Math.round(445 + wave(i, 1.1, 2) * 55);
    const moved = [0, 2, 3, 5].includes(i % 7);
    const workouts = moved ? [i % 2 ? { kind: 56, minutes: 25 + (i % 4) * 4 } : { kind: 81, minutes: 40 + (i % 3) * 5 }] : [];
    health.push({ day: d, steps, sleepMinutes, workouts });
    if (i % 11 === 5) continue; // A day now and then without a check-in.
    checkIns.push(
      perfect(d, {
        steps,
        sleepMinutes,
        sleepSource: 'watch',
        stepsSource: 'watch',
        exercise: moved ? 'done' : i % 7 === 4 ? 'missed' : 'rest',
        exerciseType: moved ? (i % 2 ? 'cardio' : 'strength') : null,
        intensity: moved ? 'moderate' : null,
        hunger: i % 5 === 0 ? 'medium' : 'short',
        protein: half(3.1 + wave(i, 0.9, 0) * 0.9),
        fiber: half(2.7 + wave(i, 1.3, 1) * 0.9),
        starch: half(3.7 + wave(i, 0.7, 3) * 0.9),
        fun: half(1.1 + wave(i, 1.9, 1) * 0.9),
        milk: half(1 + wave(i, 1.2, 2) * 0.5),
        water: Math.round((2.05 + wave(i, 1.4, 0) * 0.5) * 4) / 4,
      }),
    );
  }
  const weights = Array.from({ length: weeks }, (_, i) => ({
    day: addDays(today, (i - weeks) * 7),
    kg: Math.round((70 - i * 0.45 + wave(i, 2.1, 0) * 0.3) * 10) / 10,
  }));
  return { checkIns, health, weights, firstDay: addDays(today, -days) };
}

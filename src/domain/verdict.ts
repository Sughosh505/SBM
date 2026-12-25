import { formatMinutes, formatNumber } from './format';
import type { AmountQuestion } from './questions';
import { SLEEP_SLACK, STEPS_SHARE } from './score';
import type { Targets } from './types';

const NEAR = '. Close enough for the star';

export interface Verdict {
  text: string;
  /** Would this answer land on target? */
  hit: boolean;
}

/** How an amount compares with its goal, in words that follow the finger. */
export function verdict(id: AmountQuestion['id'], value: number, t: Targets): Verdict {
  const goal = t[id];
  const n = formatNumber(goal);
  switch (id) {
    case 'sleepMinutes':
      return value >= goal
        ? { text: `That meets your goal of ${formatMinutes(goal)}`, hit: true }
        : { text: `${formatMinutes(goal - value)} under your goal of ${formatMinutes(goal)}${value >= goal - SLEEP_SLACK ? NEAR : ''}`, hit: false };
    case 'steps':
      return value >= goal
        ? { text: `That meets your goal of ${n}`, hit: true }
        : { text: `${formatNumber(goal - value)} to go for your goal of ${n}${value >= goal * STEPS_SHARE ? NEAR : ''}`, hit: false };
    case 'protein':
      if (value > goal + 1.5) return { text: `More than you need. Your goal is ${n}`, hit: false };
      return value >= goal ? { text: `That meets your goal of ${n}`, hit: true } : { text: `Your goal is ${n}`, hit: false };
    case 'starch':
      if (value > goal) return { text: `Over your goal of ${n}`, hit: false };
      return value >= goal - 0.5
        ? { text: `Right on your goal of ${n}`, hit: true }
        : { text: `Your goal is ${formatNumber(goal - 0.5)} to ${n}`, hit: false };
    case 'fiber':
      return value >= goal ? { text: `That meets your goal of ${n}`, hit: true } : { text: `Your goal is ${n} or more`, hit: false };
    case 'water':
      return value >= goal
        ? { text: `That meets your goal of ${n} litres`, hit: true }
        : { text: `Your goal is ${n} litres or more`, hit: false };
    case 'fun':
    case 'milk':
      return value <= goal
        ? { text: `Within your goal of ${n} or less`, hit: true }
        : { text: `Over your goal of ${n} or less`, hit: false };
  }
}

const GLASS = 0.25;
/** 2.25 litres is "9 glasses". */
export const glasses = (litres: number): string => {
  const n = Math.round(litres / GLASS);
  return n === 1 ? '1 glass' : `${n} glasses`;
};

import type { AmountQuestion } from '@/domain/questions';
import type { Tape } from './Ruler';

const number = new Intl.NumberFormat('en-IN');

/** How each amount is laid out on the tape: roughly one swipe covers a normal day. */
export const TAPES: Record<AmountQuestion['unit'] | 'kg' | 'cm' | 'days' | 'points', Tape> = {
  time: { step: 15, gap: 17, tickEvery: 1, labelEvery: 4, label: (v) => `${v / 60}h` },
  steps: { step: 50, gap: 2.2, tickEvery: 5, labelEvery: 40, label: (v) => number.format(v) },
  servings: { step: 0.5, gap: 36, tickEvery: 1, labelEvery: 2, label: String },
  litres: { step: 0.25, gap: 24, tickEvery: 1, labelEvery: 4, label: (v) => `${v} L` },
  kg: { step: 0.1, gap: 9, tickEvery: 1, labelEvery: 10, label: String },
  cm: { step: 1, gap: 12, tickEvery: 1, labelEvery: 5, label: String },
  days: { step: 1, gap: 56, tickEvery: 1, labelEvery: 1, label: String },
  points: { step: 1, gap: 10, tickEvery: 1, labelEvery: 10, label: String },
};

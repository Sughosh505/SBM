import { formatKg } from './format';
import { bmi, round1 } from './weight';

export type BmiRange = 'under' | 'normal' | 'over' | 'obese' | 'severe';

/** The ranges of the World Health Organization for adults. Each begins at `from` and ends below the next. */
export const BMI_RANGES: readonly { id: BmiRange; name: string; from: number; text: string }[] = [
  { id: 'under', name: 'Underweight', from: 0, text: 'below 18.5' },
  { id: 'normal', name: 'Normal', from: 18.5, text: '18.5 to 24.9' },
  { id: 'over', name: 'Overweight', from: 25, text: '25 to 29.9' },
  { id: 'obese', name: 'Obese', from: 30, text: '30 to 39.9' },
  { id: 'severe', name: 'Severely obese', from: 40, text: '40 or more' },
];
/** Where the picture begins and ends. Nobody falls off it: what lies beyond stands at its end. */
const ENDS = { from: 12, to: 50 };

export const bmiIndex = (value: number): number => BMI_RANGES.findLastIndex((r) => value >= r.from);

/** Where the needle points, from 0 to 1. Each range is a fifth of the scale, as wide as it may be. */
export function bmiShare(value: number): number {
  const i = bmiIndex(value);
  const from = BMI_RANGES[i]!.from || ENDS.from;
  const to = BMI_RANGES[i + 1]?.from ?? ENDS.to;
  return (i + Math.min(1, Math.max(0, (value - from) / (to - from)))) / BMI_RANGES.length;
}

/** The lightest weight, to 0.1 kg, whose BMI shows as this or more. */
function lightest(from: number, heightCm: number): number {
  let kg = round1(from * (heightCm / 100) ** 2 - 0.5);
  while (bmi(kg, heightCm)! < from) kg = round1(kg + 0.1);
  return kg;
}

/** The kilos of a range at this height, both ends included. An open end is null. */
export function kilosOf(index: number, heightCm: number): { from: number | null; to: number | null } {
  const next = BMI_RANGES[index + 1];
  return {
    from: index ? lightest(BMI_RANGES[index]!.from, heightCm) : null,
    to: next ? round1(lightest(next.from, heightCm) - 0.1) : null,
  };
}

export function kilosText(index: number, heightCm: number): string {
  const { from, to } = kilosOf(index, heightCm);
  if (from === null) return `up to ${formatKg(to!)}\u00a0kg`;
  return to === null ? `${formatKg(from)}\u00a0kg or more` : `${formatKg(from)} to ${formatKg(to)}\u00a0kg`;
}

/** Which side of the normal range this is on, and how far from its edge. Says it as a fact, without a verdict. */
export function bmiSide(value: number, kg: number, heightCm: number): string {
  const normal = BMI_RANGES[1]!.from;
  const over = BMI_RANGES[2]!.from;
  const { from, to } = kilosOf(1, heightCm);
  if (value < normal) return `Below the normal range. It begins ${formatKg(round1(from! - kg))}\u00a0kg higher, at ${formatKg(from!)}\u00a0kg.`;
  if (value >= over) return `Above the normal range. It ends ${formatKg(round1(kg - to!))}\u00a0kg lower, at ${formatKg(to!)}\u00a0kg.`;
  const place = (value - normal) / (over - normal);
  if (place < 1 / 3) return `On the lighter side of normal, ${formatKg(round1(kg - from!))}\u00a0kg above where it begins.`;
  if (place > 2 / 3) return `On the heavier side of normal, ${formatKg(round1(to! - kg))}\u00a0kg below where it ends.`;
  return 'In the middle of the normal range.';
}

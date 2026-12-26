import { describe, expect, it } from 'vitest';
import { BMI_RANGES, bmiIndex, bmiShare, bmiSide, kilosOf, kilosText } from './bmi';
import { bmi, round1 } from './weight';

const name = (value: number) => BMI_RANGES[bmiIndex(value)]!.name;

describe('the ranges of BMI', () => {
  it('begin exactly where they say', () => {
    expect([18.4, 18.5, 24.9, 25, 29.9, 30, 39.9, 40].map(name)).toEqual(['Underweight', 'Normal', 'Normal', 'Overweight', 'Overweight', 'Obese', 'Obese', 'Severely obese']);
  });
  it('are a fifth of the scale each, and the needle never leaves it', () => {
    expect([18.5, 25, 30, 40].map(bmiShare)).toEqual([0.2, 0.4, 0.6, 0.8]);
    expect(bmiShare(27.5)).toBeCloseTo(0.5);
    expect([5, 12, 50, 90].map(bmiShare)).toEqual([0, 0, 1, 1]);
  });
  it('meet without a gap in kilos, and agree with the BMI that is shown', () => {
    for (const cm of [120, 148, 165, 175.5, 200, 220]) {
      BMI_RANGES.forEach((_, i) => {
        const { from, to } = kilosOf(i, cm);
        if (from !== null) expect([cm, i, bmiIndex(bmi(from, cm)!)]).toEqual([cm, i, i]);
        if (to !== null) expect([cm, i, bmiIndex(bmi(to, cm)!)]).toEqual([cm, i, i]);
        if (to !== null) expect(kilosOf(i + 1, cm).from).toBe(round1(to + 0.1));
      });
    }
    expect([0, 1, 4].map((i) => kilosText(i, 165))).toEqual(['up to 50.2\u00a0kg', '50.3 to 67.9\u00a0kg', '108.8\u00a0kg or more']);
  });
  it('say which side a weight is on, and how far it is from the edge', () => {
    const side = (kg: number) => bmiSide(bmi(kg, 165)!, kg, 165).replaceAll('\u00a0', ' ');
    expect(side(48)).toBe('Below the normal range. It begins 2.3 kg higher, at 50.3 kg.');
    expect(side(52)).toBe('On the lighter side of normal, 1.7 kg above where it begins.');
    expect(side(59)).toBe('In the middle of the normal range.');
    expect(side(67.2)).toBe('On the heavier side of normal, 0.7 kg below where it ends.');
    expect(side(70)).toBe('Above the normal range. It ends 2.1 kg lower, at 67.9 kg.');
  });
});

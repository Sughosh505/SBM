import { expect, it } from 'vitest';
import { GUIDES, sampleTotals } from './guide';
import { DEFAULT_TARGETS } from './types';

it('the sample day adds up exactly to the default goals', () => {
  const { protein, fiber, starch, milk, fun, water } = DEFAULT_TARGETS;
  expect(sampleTotals()).toEqual({ protein, fiber, starch, milk, fun, water });
});

it('every guide says what counts and gives advice', () => {
  for (const g of GUIDES) {
    expect(g.portions.length).toBeGreaterThan(1);
    expect(g.tips.length).toBeGreaterThan(1);
    expect(new Set(g.portions.map((p) => p.food)).size).toBe(g.portions.length);
  }
});

import { describe, expect, it } from 'vitest';
import { GUIDES, guideInHash, sampleTotals } from './guide';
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

describe('links into the guide', () => {
  it('finds the group a hash names, and nothing otherwise', () => {
    expect(guideInHash('#starch')).toBe('starch');
    expect(guideInHash('')).toBeNull();
    expect(guideInHash('#rice')).toBeNull();
  });
});

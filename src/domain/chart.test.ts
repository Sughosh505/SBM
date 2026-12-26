import { describe, expect, it } from 'vitest';
import { chartTop, curve, nearest, runs, weightLines } from './chart';
import { buildHistory } from './history';
import { weekTrend } from './stats';
import { perfect } from './testing';
import { DEFAULT_TARGETS } from './types';

const DAY = '2026-12-07';
const trend = (id: Parameters<typeof weekTrend>[1], change = {}) =>
  weekTrend(buildHistory({ checkIns: [perfect(DAY, change)], health: [], targets: DEFAULT_TARGETS, firstDay: DAY }), id, DAY, '2026-12-26');

describe('the height of a chart', () => {
  it('has room for the goal and for every value', () => {
    expect(chartTop(trend('steps', { steps: 3_000 }))).toBeCloseTo(11_400 * 1.25 * 1.05);
    expect(chartTop(trend('steps', { steps: 30_000 }))).toBeCloseTo(31_500);
    expect(chartTop(trend('protein', { protein: 0 }))).toBeCloseTo(5 * 1.05);
  });
  it('is fixed where the answers have an end', () => {
    expect([chartTop(trend('score')), chartTop(trend('food')), chartTop(trend('hunger')), chartTop(trend('exercise')), chartTop(trend('exercise'), true)]).toEqual([100, 100, 3, 3, 7]);
  });
  it('is never zero, even when the goal is none and none was eaten', () => {
    expect(chartTop(trend('fun', { fun: 0, targets: { ...DEFAULT_TARGETS, fun: 0 } }))).toBeGreaterThan(0);
  });
});

it('breaks the line wherever a day is missing', () => {
  expect(runs([true, true, false, true, false, false, true])).toEqual([[0, 1], [3, 3], [6, 6]]);
  expect(runs([false, false])).toEqual([]);
});

it('draws a line that stays between its spots', () => {
  expect(curve([[0, 10]])).toBe('M0 10');
  expect(curve([[0, 10], [10, 0]])).toBe('M0 10C5 10 5 0 10 0');
});

describe('the lines behind the weights', () => {
  it('are whole kilos around every weight', () => {
    expect(weightLines([70, 67.2, 66.5])).toEqual([66, 67, 68, 69, 70]);
    expect(weightLines([81.4, 70])).toEqual([70, 75, 80, 85]);
    expect(weightLines([70])).toEqual([69, 70, 71]);
  });
  it('are never more than five', () => {
    for (const low of [30, 57.3, 140]) for (let more = 0; more <= 60; more += 0.7) {
      const lines = weightLines([low, low + more]);
      expect(lines.length).toBeLessThanOrEqual(5);
      expect(lines.length).toBeGreaterThan(1);
      expect(lines[0]).toBeLessThanOrEqual(low);
      expect(lines.at(-1)).toBeGreaterThanOrEqual(low + more);
    }
  });
});

it('finds the day nearest to a finger', () => {
  const places = [0.1, 0.5, 0.9];
  expect([-1, 0.29, 0.31, 0.6, 3].map((at) => nearest(places, at))).toEqual([0, 0, 1, 1, 2]);
});

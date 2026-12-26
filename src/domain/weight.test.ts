import { describe, expect, it } from 'vitest';
import { bmi, latestWeight, milestones, nextMilestone, roadShare, startingWeight, weighInDue } from './weight';

describe('weigh-ins', () => {
  const weights = [{ day: '2026-12-20', kg: 80 }, { day: '2026-12-13', kg: 81 }];
  it('are due after seven days, or when there is none', () => {
    expect(latestWeight(weights)!.kg).toBe(80);
    expect(weighInDue(weights, '2026-12-26')).toBe(false);
    expect(weighInDue(weights, '2026-12-27')).toBe(true);
    expect(weighInDue([], '2026-12-27')).toBe(true);
  });
  it('work out BMI only when height is known', () => {
    expect(bmi(80, 175)).toBe(26.1);
    expect(bmi(80, null)).toBeNull();
  });
});

describe('milestones', () => {
  it('come every 5% of the starting weight', () => {
    expect(nextMilestone(80, 80, 65)).toEqual({ from: 80, to: 76, progress: 0, isGoal: false });
    expect(nextMilestone(80, 78, 65)).toMatchObject({ to: 76, progress: 0.5 });
    expect(nextMilestone(80, 76, 65)).toEqual({ from: 76, to: 72, progress: 0, isGoal: false });
  });
  it('end at the goal itself', () => {
    expect(nextMilestone(80, 78, 77)).toMatchObject({ from: 80, to: 77, isGoal: true });
    expect(nextMilestone(80, 77, 77)).toBeNull();
    expect(nextMilestone(80, 76, 77)).toBeNull();
  });
  it('stay at the first one after going the wrong way', () => {
    expect(nextMilestone(80, 82, 65)).toEqual({ from: 80, to: 76, progress: 0, isGoal: false });
  });
  it('work for gaining weight', () => {
    expect(nextMilestone(50, 51, 60)).toMatchObject({ from: 50, to: 52.5, progress: 0.4, isGoal: false });
  });
  it('need a goal', () => {
    expect(nextMilestone(80, 78, null)).toBeNull();
    expect(nextMilestone(80, 78, 80)).toBeNull();
  });
});

describe('the road to the goal weight', () => {
  it('has a stop every 5% of the start, and ends at the goal', () => {
    expect(milestones(70, 63)).toEqual([66.5, 63]);
    expect(milestones(90, 65)).toEqual([85.5, 81, 76.5, 72, 67.5, 65]);
    expect(milestones(50, 56)).toEqual([52.5, 55, 56]);
    expect(milestones(70, 69)).toEqual([69]);
    expect(milestones(70, 70)).toEqual([]);
  });
  it('agrees with the next milestone all the way', () => {
    for (const [start, goal] of [[90, 65], [50, 56], [71.3, 60.2]] as const) {
      const stops = milestones(start, goal);
      for (const [i, stop] of stops.entries()) {
        const before = i ? stops[i - 1]! : start;
        expect(nextMilestone(start, (before + stop) / 2, goal)).toMatchObject({ to: stop, isGoal: stop === goal });
      }
      expect(nextMilestone(start, goal, goal)).toBeNull();
    }
  });
  it('knows how far along a weight is, and stays on the road', () => {
    expect(roadShare(70, 66.5, 63)).toBeCloseTo(0.5);
    expect(roadShare(50, 53, 56)).toBeCloseTo(0.5);
    expect(roadShare(70, 72, 63)).toBe(0);
    expect(roadShare(70, 60, 63)).toBe(1);
  });
});

describe('the start of the road', () => {
  const weights = [{ day: '2026-12-20', kg: 80 }, { day: '2026-12-13', kg: 81 }];
  it('is what was given at setup, or else the first weigh-in', () => {
    expect(startingWeight(90, weights)).toBe(90);
    expect(startingWeight(null, weights)).toBe(81);
    expect(startingWeight(null, [])).toBeNull();
  });
});

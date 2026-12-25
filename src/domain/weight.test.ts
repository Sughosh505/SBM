import { describe, expect, it } from 'vitest';
import { bmi, latestWeight, nextMilestone, weighInDue } from './weight';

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

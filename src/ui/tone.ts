/** The four pillars. Each has one colour, used for its marks and never for words. */
export type Tone = 'sleep' | 'steps' | 'exercise' | 'food';

/** `dim` is for days gone by, next to a bright one. */
export const TONE: Record<Tone, { fill: string; dim: string; icon: string }> = {
  sleep: { fill: 'bg-sleep', dim: 'bg-sleep-dim', icon: 'text-sleep' },
  steps: { fill: 'bg-steps', dim: 'bg-steps-dim', icon: 'text-steps' },
  exercise: { fill: 'bg-exercise', dim: 'bg-exercise-dim', icon: 'text-exercise' },
  food: { fill: 'bg-food', dim: 'bg-food-dim', icon: 'text-food' },
};

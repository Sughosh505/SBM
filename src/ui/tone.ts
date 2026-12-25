/** The four pillars. Each has one colour, used for its marks and never for text on the page. */
export type Tone = 'sleep' | 'steps' | 'exercise' | 'food';

export const TONE: Record<Tone, { fill: string; dim: string; ink: string; icon: string; css: string }> = {
  sleep: { fill: 'bg-sleep', dim: 'bg-sleep-dim', ink: 'text-sleep-ink', icon: 'text-sleep', css: 'var(--color-sleep)' },
  steps: { fill: 'bg-steps', dim: 'bg-steps-dim', ink: 'text-steps-ink', icon: 'text-steps', css: 'var(--color-steps)' },
  exercise: { fill: 'bg-exercise', dim: 'bg-exercise-dim', ink: 'text-exercise-ink', icon: 'text-exercise', css: 'var(--color-exercise)' },
  food: { fill: 'bg-food', dim: 'bg-food-dim', ink: 'text-food-ink', icon: 'text-food', css: 'var(--color-food)' },
};

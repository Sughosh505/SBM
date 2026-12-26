/** The four pillars. Each has one colour, used for its marks and never for words. */
export type Tone = 'sleep' | 'steps' | 'exercise' | 'food';

/** `dim` is for days gone by, next to a bright one. `glow` lights a pane of glass from inside. */
export const TONE: Record<Tone, { fill: string; dim: string; icon: string; glow: string }> = {
  sleep: { fill: 'bg-sleep', dim: 'bg-sleep-dim', icon: 'text-sleep', glow: 'glow-sleep' },
  steps: { fill: 'bg-steps', dim: 'bg-steps-dim', icon: 'text-steps', glow: 'glow-steps' },
  exercise: { fill: 'bg-exercise', dim: 'bg-exercise-dim', icon: 'text-exercise', glow: 'glow-exercise' },
  food: { fill: 'bg-food', dim: 'bg-food-dim', icon: 'text-food', glow: 'glow-food' },
};

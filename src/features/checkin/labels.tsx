import { BarbellIcon, CouchIcon, LightningIcon, PersonSimpleRunIcon, XCircleIcon } from '@phosphor-icons/react';
import { EXERCISE_LABEL, formatMinutes, formatNumber, HUNGER_LABEL, INTENSITY_LABEL, TYPE_LABEL } from '@/domain/format';
import type { GuideId } from '@/domain/guide';
import type { ChoiceQuestion, QuestionId } from '@/domain/questions';
import type { Answers } from '@/domain/types';
import type { Choice } from '@/ui/Choices';
import { Meter } from '@/ui/Choices';
import type { Tone } from '@/ui/tone';

/** Short names, for the review and the day's details. */
export const SHORT: Record<QuestionId, string> = {
  sleepMinutes: 'Sleep',
  steps: 'Steps',
  exercise: 'Exercise',
  exerciseType: 'Type',
  intensity: 'Intensity',
  hunger: 'Hunger',
  protein: 'Protein',
  fiber: 'Fiber',
  starch: 'Starch',
  fun: 'Fun foods',
  milk: 'Milk or curd',
  water: 'Water',
};

export const QUESTION_TONE = (id: QuestionId): Tone => {
  if (id === 'sleepMinutes') return 'sleep';
  if (id === 'steps') return 'steps';
  return id === 'exercise' || id === 'exerciseType' || id === 'intensity' ? 'exercise' : 'food';
};

export const HELP: Partial<Record<QuestionId, GuideId>> = {
  protein: 'protein',
  fiber: 'fiber',
  starch: 'starch',
  fun: 'fun',
  milk: 'milk',
  water: 'water',
};

const servings = (n: number) => `${formatNumber(n)} ${n === 1 ? 'serving' : 'servings'}`;

/** An answer in words. */
export function answerText(id: QuestionId, a: Answers): string {
  switch (id) {
    case 'sleepMinutes':
      return formatMinutes(a.sleepMinutes);
    case 'steps':
      return formatNumber(a.steps);
    case 'exercise':
      return EXERCISE_LABEL[a.exercise];
    case 'exerciseType':
      return a.exerciseType ? TYPE_LABEL[a.exerciseType] : '';
    case 'intensity':
      return a.intensity ? INTENSITY_LABEL[a.intensity] : '';
    case 'hunger':
      return HUNGER_LABEL[a.hunger];
    case 'water':
      return `${formatNumber(a.water)} ${a.water === 1 ? 'litre' : 'litres'}`;
    default:
      return servings(a[id]);
  }
}

export function choicesFor(id: ChoiceQuestion['id']): Choice[] {
  switch (id) {
    case 'exercise':
      return [
        { value: 'done', label: EXERCISE_LABEL.done, icon: <BarbellIcon weight="fill" /> },
        { value: 'missed', label: EXERCISE_LABEL.missed, icon: <XCircleIcon weight="fill" /> },
        { value: 'rest', label: EXERCISE_LABEL.rest, icon: <CouchIcon weight="fill" /> },
      ];
    case 'exerciseType':
      return [
        { value: 'strength', label: TYPE_LABEL.strength, note: 'Weights, bands, push-ups', icon: <BarbellIcon weight="fill" /> },
        { value: 'cardio', label: TYPE_LABEL.cardio, note: 'Brisk walk, cycling, swimming', icon: <PersonSimpleRunIcon weight="fill" /> },
        { value: 'both', label: TYPE_LABEL.both, note: 'Some of each', icon: <LightningIcon weight="fill" /> },
      ];
    case 'intensity':
      return [
        { value: 'light', label: INTENSITY_LABEL.light, note: 'You could sing', icon: <Meter lit={1} of={3} /> },
        { value: 'moderate', label: INTENSITY_LABEL.moderate, note: 'You could talk, but not sing', icon: <Meter lit={2} of={3} /> },
        { value: 'hard', label: INTENSITY_LABEL.hard, note: 'Only a few words at a time', icon: <Meter lit={3} of={3} /> },
      ];
    case 'hunger':
      return [
        { value: 'none', label: HUNGER_LABEL.none, icon: <Meter lit={0} of={3} /> },
        { value: 'short', label: HUNGER_LABEL.short, icon: <Meter lit={1} of={3} /> },
        { value: 'medium', label: HUNGER_LABEL.medium, icon: <Meter lit={2} of={3} /> },
        { value: 'long', label: HUNGER_LABEL.long, icon: <Meter lit={3} of={3} /> },
      ];
  }
}

import type { Targets } from '@/domain/types';

export interface Answer {
  /** The part of the address after `#`. */
  id: string;
  question: string;
  text: string;
  link?: { to: string; label: string };
}

/** The help texts. Every fact is one that SPEC.md states, with the person's own goals filled in. */
export function answers(t: Targets): Answer[] {
  const rest = 7 - t.exerciseDays;
  return [
    {
      id: 'when',
      question: 'When can I check in?',
      text: "A day's check-in opens at 6\u00a0pm and closes at 6\u00a0pm the next day. So one is always open: today's in the evening, yesterday's before that.",
    },
    {
      id: 'change',
      question: 'Can I change an answer later?',
      text: 'Yes, until that check-in closes. Tap "Check-in complete" on Home, then the answer. After that the day can only be read.',
    },
    {
      id: 'stars',
      question: 'What are the stars?',
      text: 'Up to four a day: sleep within one hour of your goal or longer, at least 95% of your step goal, exercise or a planned rest day, and reaching your food points goal.',
    },
    {
      id: 'points',
      question: 'What are food points?',
      text: `A mark out of 100 for protein, fiber, starch, hunger, fun foods, milk or curd and water. On target earns full points and close earns part of them. Your goal is ${t.foodPoints} a day.`,
    },
    {
      id: 'serving',
      question: 'What is a serving?',
      text: 'An everyday amount of one food, such as ¾\u00a0cup of cooked rice or one medium fruit. The food guide shows one serving for each food group.',
      link: { to: '/food', label: 'Open the food guide' },
    },
    {
      id: 'rest',
      question: 'Does a rest day cost me a star?',
      text: rest
        ? `Not while the week has room for it. With your goal of ${t.exerciseDays} exercise ${t.exerciseDays === 1 ? 'day' : 'days'}, ${rest === 1 ? 'one rest day' : `${rest} rest days`} a week, Monday to Sunday, ${rest === 1 ? 'keeps its' : 'keep their'} star.`
        : 'With a goal of 7 exercise days the week has no room for one, so a rest day gets no exercise star. A lower goal leaves room.',
    },
    {
      id: 'score',
      question: 'What does the day score mean?',
      text: 'A number out of 100, the average of four parts. Sleep and steps count as the share of your goal you reached, exercise or a planned rest day as 100, and food as its points.',
    },
    {
      id: 'missed',
      question: 'What happens if I miss a day?',
      text: 'It shows as missed and can no longer be filled in. It has no stars, and a count of days in a row starts again.',
    },
    {
      id: 'offline',
      question: 'What happens without internet?',
      text: 'Your check-in and your changes are kept on this phone. They are sent when there is internet again.',
    },
    {
      id: 'watch',
      question: 'Why are my steps or my sleep missing?',
      text: 'They come from your watch through Health Connect, only in the Android app. You can always type them in the check-in. The Watch page shows the connection.',
      link: { to: '/profile/watch', label: 'Open Watch' },
    },
    {
      id: 'reminder',
      question: 'Why did a reminder not come?',
      text: 'The phone may have put SBM to sleep to save battery. The Reminders page shows what to check.',
      link: { to: '/profile/reminders', label: 'Open Reminders' },
    },
    {
      id: 'private',
      question: 'Who can see my answers?',
      text: 'Nobody else in the app. Each person sees only their own answers and results.',
    },
    {
      id: 'password',
      question: 'I forgot my password',
      text: 'Ask the person who set SBM up. They can give you a new one.',
    },
  ];
}

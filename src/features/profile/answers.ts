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
      id: 'meals',
      question: 'Can I add my food during the day?',
      text: 'Yes, in Meals. Add the servings after each meal and count your water by the glass. The check-in then starts from what they add up to. A meal added after the check-in still counts until 6\u00a0pm the next day, except where you set a number by hand.',
      link: { to: '/meals', label: 'Open Meals' },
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
        ? `No, as long as the week has room for it. Your goal is ${t.exerciseDays} exercise ${t.exerciseDays === 1 ? 'day' : 'days'} a week, so ${rest === 1 ? 'one rest day keeps its star' : `${rest} rest days keep their star`}. A week runs from Monday to Sunday.`
        : 'Yes. Your goal is 7 exercise days a week, which leaves no room for a rest day. A lower goal does.',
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
      id: 'workouts',
      question: 'Which workouts does the check-in know about?',
      text: 'Those that your watch recorded that day, such as a run or weights. They fill in that you exercised and which type it was, and you can change both. A walk counts as steps, not as exercise. How intense it was is always yours to say. Home and Stats show them too.',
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

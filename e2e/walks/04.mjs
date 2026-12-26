import { start } from './start.mjs';

/** Answers every question by name, the way someone using a screen reader would. */
export default async function steps(w) {
  await w.clock(20);
  await start(w);
  await w.open('/check-in');
  await w.see('How many hours did you sleep last night?');
  await w.click('button', 'Less sleep');
  await w.click('button', 'Next');
  await w.type('Steps, as a number', '11600');
  await w.click('button', 'Next');
  await w.click('radio', 'Yes');
  await w.click('button', 'Next');
  await w.click('radio', 'Endurance Brisk walk, cycling, swimming');
  await w.click('button', 'Next');
  await w.click('radio', 'Moderate You could talk, but not sing');
  await w.click('button', 'Next');
  await w.click('radio', '1-2 hours');
  await w.click('button', 'Next');
  await w.see('How many protein servings did you have today?');
  await w.click('button', 'What counts as protein?');
  await w.see('Low fat paneer');
  await w.shot('04-1-help');
  await w.click('button', 'Got it');
  for (const [name, n] of [['Protein', '3.5'], ['Fiber', '3'], ['Starch', '3.5'], ['Fun foods', '1'], ['Milk or curd', '1']]) {
    await w.type(`${name}, as a number`, n);
    await w.click('button', 'Next');
  }
  await w.type('Water, as a number', '2');
  await w.shot('04-2-water');
  await w.click('button', 'Save');
  await w.see('All four stars');
  await w.shot('04-3-finish');
  w.say('answered all 12 questions, opened the help, and got four stars');
  await w.click('button', 'Continue');
  await w.open('/check-in');
  await w.see('Your answers');
  await w.see('11,600');
  w.say('the saved answers come back for review');
}

import { start } from './start.mjs';

const ANSWERS = [
  ['Protein', '3.5'],
  ['Fiber', '2'],
  ['Starch', '3.5'],
  ['Fun foods', '1'],
  ['Milk or curd', '1'],
];

/** Sees empty stats, does one check-in, and finds it in the charts, the weight and the badges. */
export default async function steps(w) {
  await w.clock(20);
  await start(w);
  await w.click('link', 'Stats');
  await w.see('Your charts start with your first check-in');
  await w.shot('07-1-new');
  w.say('without a check-in the stats say what will be here');

  await w.click('link', 'Go to Home');
  await w.click('button', 'Start check-in');
  await w.see('How many hours did you sleep last night?');
  await w.click('button', 'Next');
  await w.type('Steps, as a number', '9000');
  await w.click('button', 'Next');
  await w.click('radio', 'Took a rest day');
  await w.click('button', 'Next');
  await w.click('radio', '1-2 hours');
  await w.click('button', 'Next');
  for (const [name, servings] of ANSWERS) {
    await w.type(`${name}, as a number`, servings);
    await w.click('button', 'Next');
  }
  await w.type('Water, as a number', '2');
  await w.click('button', 'Save');
  await w.click('button', 'Continue');
  await w.click('link', 'Stats');
  await w.see('0 stars from 1 check-in');
  await w.see('On target 0 of 1 day');
  await w.shot('07-2-effort');
  w.say('one check-in is in every chart');

  await w.see('slider "Steps, day by day"');
  await w.click('radio', '8 weeks');
  await w.see('Last 8 weeks');
  await w.see('slider "Steps, week by week"');
  await w.shot('07-3-long');
  w.say('eight weeks can be seen at once');

  await w.click('radio', 'Progress');
  await w.see('The same as at the start.');
  await w.see('BMI');
  await w.see('of 8 earned');
  await w.shot('07-4-progress');
  w.say('weight, BMI and badges are under Progress');
}

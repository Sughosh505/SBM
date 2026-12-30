import { start } from './start.mjs';

/** Adds two meals and some water, and finds them again in the check-in. */
export default async function steps(w) {
  await w.clock(20);
  await start(w);
  await w.click('link', 'Meals');
  await w.see('Today so far');
  await w.click('button', 'Breakfast Nothing added yet');
  await w.click('button', 'More protein');
  await w.click('button', 'More protein');
  await w.click('button', 'More starch');
  await w.shot('15-1-breakfast');
  await w.click('button', 'Save');
  await w.find('button', 'Breakfast 1 protein, 0.5 starch');
  await w.click('button', 'Add another meal');
  await w.type('Name', 'Tea');
  await w.click('button', 'More milk or curd');
  await w.click('button', 'Save');
  await w.find('button', 'Tea 0.5 milk or curd');
  await w.click('button', 'Add a glass');
  await w.click('button', 'Add a glass');
  await w.see('2 glasses');
  await w.shot('15-2-added');
  w.say('two meals and two glasses of water add up');

  await w.open('/check-in');
  await w.click('button', 'Next');
  await w.click('button', 'None');
  await w.click('radio', 'Took a rest day');
  await w.click('button', 'Next');
  await w.click('radio', '1-2 hours');
  await w.click('button', 'Next');
  await w.see('From your meals');
  await w.shot('15-3-check-in');
  for (const _ of ['protein', 'fiber', 'starch', 'fun foods', 'milk']) await w.click('button', 'Next');
  await w.see('That is 2 glasses');
  await w.click('button', 'Save');
  await w.click('button', 'Continue');
  w.say('the check-in starts from them');
}

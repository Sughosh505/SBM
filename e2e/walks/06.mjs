import { start } from './start.mjs';

/** Looks something up in the food guide. */
export default async function steps(w) {
  await w.clock(20);
  await start(w);
  await w.click('link', 'Food');
  await w.see('Food guide');
  await w.click('button', 'Starch 3.5 a day');
  await w.see('Upma or poha');
  await w.shot('06-1-starch');
  await w.click('button', 'Starch 3.5 a day');
  w.say('a food group opens and closes again');
  await w.click('button', /button "Dinner .*Adds 1 protein, 1.5 fiber, 1.5 starch"/);
  await w.find('button', /button "Dinner .*\[pressed\]/);
  await w.shot('06-2-dinner');
  w.say('a meal of the sample day shows what it adds');
}

import { start } from './start.mjs';

/** The whole of Home as a new person meets it, found by name alone. */
export default async function steps(w) {
  await w.clock(20);
  await start(w);
  await w.see('Good evening, Asha');
  await w.see('0 stars so far');
  await w.see('This week');
  await w.shot('05-1-home');
  w.say('Home greets a new person, with the check-in ready');

  await w.click('link', 'Update weight 70.0 kg, today');
  await w.see('What do you weigh today?');
  await w.click('button', 'Less weight');
  await w.see('0.1 kg less than today.');
  await w.click('button', 'Save');
  await w.find('link', 'Update weight 69.9 kg, today');
  w.say('a weigh-in shows up on Home');

  await w.click('button', 'Start check-in');
  await w.see('How many hours did you sleep last night?');
  await w.click('button', 'Next');
  await w.see('How many steps did you walk today?');
  await w.click('button', 'Close');
  await w.click('button', 'Continue check-in');
  await w.type('Steps, as a number', '12000');
  await w.click('button', 'Next');
  await w.click('radio', 'Took a rest day');
  await w.click('button', 'Next');
  await w.click('radio', '1-2 hours');
  await w.click('button', 'Next');
  for (const [name, n] of [['Protein', '3.5'], ['Fiber', '3'], ['Starch', '3.5'], ['Fun foods', '1'], ['Milk or curd', '1']]) {
    await w.type(`${name}, as a number`, n);
    await w.click('button', 'Next');
  }
  await w.type('Water, as a number', '2');
  await w.click('button', 'Save');
  await w.see('All four stars');
  await w.click('button', 'Continue');
  await w.find('link', '4 stars so far');
  await w.find('button', 'Check-in complete');
  await w.shot('05-2-done');
  w.say('a check-in left half way goes on where it was, and its four stars land on Home');

  await w.click('button', /button "\w+day \d+ \w+, 4 of 4 stars"/);
  await w.see('Day score');
  await w.see('100 points');
  await w.shot('05-3-day');
  await w.click('button', 'Close');
  for (const [tab, title] of [['Meals', 'Meals'], ['Food', 'Food guide'], ['Stats', 'Stats'], ['Profile', 'Profile'], ['Home', 'Good evening, Asha']]) {
    await w.click('link', tab);
    await w.find('heading', title);
  }
  w.say('the day opens with its answers, and the five tabs lead where they say');
}

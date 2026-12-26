import { start } from './start.mjs';

/** Switches a reminder on, moves another one, and looks at the example. */
export default async function steps(w) {
  await w.clock(20);
  await start(w);
  await w.click('link', 'Profile');
  await w.click('link', /link "Reminders /);
  await w.see('They ring only in the Android app.');
  await w.see('Every day at 8:30');
  w.say('the page says when each reminder rings');

  await w.click('switch', 'Bedtime');
  await w.see('Every day at 10');
  w.say('a reminder is switched on');

  await w.click('button', /button "Check-in Every day/);
  await w.see('Time to check in');
  await w.type('Time', '21:15');
  await w.see('9:15');
  await w.shot('09-1-check-in');
  await w.click('button', 'Save');
  await w.find('button', /button "Check-in Every day at 9:15/);
  w.say('the check-in reminder moves, with an example of it');
}

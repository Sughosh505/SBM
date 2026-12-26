import { start } from './start.mjs';

/** The watch page as a browser shows it. The phone's side is in e2e/10-watch.spec.ts. */
export default async function steps(w) {
  await w.clock(20);
  await start(w);
  await w.click('link', 'Profile');
  await w.click('link', /link "Watch /);
  await w.see('Only in the Android app');
  await w.shot('10-1-watch');
  await w.click('button', 'Back');
  await w.see('SBM version 1.0.');
  w.say('a browser says that it cannot read a watch');
}

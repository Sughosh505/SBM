import { start } from './start.mjs';

export default async function steps(w) {
  await w.open('/');
  await w.see('Welcome back');
  await w.shot('03-1-sign-in');
  await w.click('link', 'I have a family code');
  await w.click('button', 'Create account');
  await w.see('What should we call you?');
  await w.shot('03-2-empty-form');
  w.say('sign-in opens, and an empty form explains itself');
  await start(w);
  await w.see('Asha');
  await w.shot('03-3-home');
  w.say('joined with the family code, finished the setup, and landed on home');
  await w.open('/sign-in');
  await w.see('Asha');
  w.say('still signed in after a full reload');
}

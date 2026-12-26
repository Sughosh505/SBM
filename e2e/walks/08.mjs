import { start } from './start.mjs';

/** Looks around the profile, changes a goal and the name, and asks for help. */
export default async function steps(w) {
  await w.clock(20);
  await start(w);
  await w.click('link', 'Profile');
  await w.see('Since ');
  await w.see('SBM version');
  await w.shot('08-1-profile');
  w.say('the profile shows who is here');

  await w.click('button', 'Name Asha');
  await w.type('Name', 'Meera');
  await w.click('button', 'Save');
  await w.find('button', 'Name Meera');
  w.say('a new name is on the profile once the sheet closes');

  await w.click('link', /link "Goals /);
  await w.click('button', 'Protein 3.5 servings');
  await w.see('On target: 3.5 to 5');
  await w.click('button', 'More protein');
  await w.see('On target: 4 to 5.5');
  await w.shot('08-2-protein');
  await w.click('button', 'Save');
  await w.find('button', 'Protein 4 servings');
  await w.click('button', 'Back to the standard goals');
  await w.click('button', 'Use the standard goals');
  await w.find('button', 'Protein 3.5 servings');
  w.say('a goal changes, says what is on target, and goes back to the standard one');

  await w.click('button', 'Back');
  await w.click('link', /link "Help /);
  await w.click('button', 'What are the stars?');
  await w.see('95% of your step goal');
  await w.shot('08-3-help');
  await w.click('button', 'Back');
  w.say('help answers, and leads back');

  await w.click('button', 'Sign out');
  await w.see('To come back you need your email and password.');
  // The page behind the sheet has a button of the same name, so this one is asked for by its sheet.
  await w.call('browser_run_code_unsafe', { code: "async (page) => { await page.getByRole('dialog').getByRole('button', { name: 'Sign out', exact: true }).click(); }" });
  await w.see('Sign in');
  w.say('signing out asks first and leads to sign-in');
}

/** Joins as a new person (not @example.test, which the browser tests clean up when they end) and answers the first setup. Returns the email it used. */
export async function start(w, { name = 'Asha' } = {}) {
  const email = `mcp-${Date.now()}@walk.test`;
  await w.open('/join');
  await w.type('First name', name);
  await w.type('Email', email);
  await w.type('Password', 'local-only-password');
  await w.click('button', 'Create account');
  await w.see(`Hello ${name}. How long do you want to sleep each night?`);
  for (const next of ['How many steps do you want to walk each day?', 'How many days a week do you want to exercise?', 'What are your food goals for a day?', 'How tall are you?']) {
    await w.click('button', 'Next');
    await w.see(next);
  }
  await w.click('button', 'Next');
  await w.see('What do you weigh now?');
  await w.click('button', 'Next');
  await w.see('What weight would you like to reach?');
  await w.type('Goal weight in kg', '64');
  await w.click('button', 'Finish');
  return email;
}

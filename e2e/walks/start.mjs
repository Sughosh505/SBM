/** Joins as a new person (not @example.test, which the browser tests clean up when they end) and answers the first setup. Returns the email it used. */
export async function start(w, { name = 'Asha' } = {}) {
  const email = `mcp-${Date.now()}@walk.test`;
  await w.open('/join');
  await w.type('First name', name);
  await w.type('Email', email);
  await w.type('Password', 'local-only-password');
  await w.type('Family code', 'local test code');
  await w.click('button', 'Create account');
  await w.see(`Hello ${name}. These are your goals.`);
  await w.click('button', 'Sounds good');
  await w.see('How tall are you?');
  await w.click('button', 'Next');
  await w.see('What do you weigh now?');
  await w.click('button', 'Next');
  await w.see('What weight would you like to reach?');
  await w.type('Goal weight in kg', '64');
  await w.click('button', 'Finish');
  return email;
}

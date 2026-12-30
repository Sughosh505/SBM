import { start } from './start.mjs';

/** A run and some weights that the phone has sent, and the check-in that starts from them. */
export default async function steps(w) {
  await w.clock(20);
  await start(w);
  await w.find('button', 'Start check-in');
  // A browser cannot read a watch, so this sends what the phone would.
  await w.call('browser_evaluate', {
    function: `async () => {
      const { key } = JSON.parse(localStorage.getItem('CapacitorStorage.sbm.session'));
      const now = new Date();
      const day = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
      const rows = [{ day, steps: 9481, workouts: [{ kind: 56, minutes: 32 }, { kind: 81, minutes: 45 }] }];
      const answer = await fetch('/api/save', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key }, body: JSON.stringify({ table: 'health_days', rows }) });
      if (answer.status !== 204) throw new Error('Not saved: ' + answer.status);
    }`,
  });
  await w.open('/check-in');
  await w.click('button', 'Next');
  await w.see('From your watch');
  await w.click('button', 'Next');
  await w.see('On your watch: Run 32m, Weights 45m');
  await w.shot('16-1-exercise');
  await w.click('button', 'Next');
  await w.find('radio', /radio "Hybrid.*\[checked\]/);
  await w.shot('16-2-type');
  await w.click('button', 'Next');
  await w.see('How intense was it?');
  w.say('a run and weights fill in the exercise and its type, and how intense it was is asked');
}

// Uses the installed app on an emulator the way a person does: installs it, opens it, lets it fetch the
// newest pages from the website, opens it without internet, and installs a newer app over it.
//   node e2e/android/app.mjs old.apk new.apk
// Both are signed with the same key. The old one says that it is version 1.0.1. Nobody signs in, so
// nothing is written to the live database.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';

const [old, newer] = process.argv.slice(2);
const APP = 'app.sbm.daily';
const SHOTS = 'e2e/shots';
mkdirSync(SHOTS, { recursive: true });

const adb = (...args) => execFileSync('adb', args, { encoding: 'utf8', maxBuffer: 1e8 });
const shell = (command) => adb('shell', command).trim();
const say = (text) => console.log(`ok  ${text}`);

async function until(what, look, seconds = 60) {
  let last;
  for (const end = Date.now() + seconds * 1000; Date.now() < end; await wait(1000)) {
    try {
      last = await look();
      if (last) return last;
    } catch (error) {
      last = error.message;
    }
  }
  picture('11-failed');
  await explain();
  throw new Error(`Not within ${seconds} seconds: ${what}. Last: ${String(last).slice(0, 2000)}`);
}

/** Everything on the screen, as a screen reader gets it. */
const screen = () => {
  shell('uiautomator dump /data/local/tmp/screen.xml');
  return shell('cat /data/local/tmp/screen.xml');
};
const see = (text) => until(`"${text}" on the screen`, () => screen().includes(text) || null);

/** Kept as a file, and in the log for whoever cannot download files from GitHub. */
function picture(name) {
  const png = execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1e8 });
  writeFileSync(`${SHOTS}/${name}.png`, png);
  console.log(`::group::Picture ${name}\n${png.toString('base64').replace(/.{1,4000}/g, `PNG ${name} $&\n`)}::endgroup::`);
}

/** Asks the page itself what the updater sees. The emulator lets us, a phone would not. */
async function explain() {
  try {
    console.log(shell(`logcat -d --pid=$(pidof ${APP})`).split('\n').filter((l) => /capgo|updater|download|worker|chromium|console/i.test(l)).slice(-60).join('\n'));
    adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${shell(`pidof ${APP}`)}`);
    const [tab] = await (await fetch('http://localhost:9333/json')).json();
    const socket = new WebSocket(tab.webSocketDebuggerUrl);
    await new Promise((ready, no) => ((socket.onopen = ready), (socket.onerror = no)));
    const ask = (expression, id) =>
      new Promise((answer) => {
        socket.addEventListener('message', ({ data }) => JSON.parse(data).id === id && answer(data));
        socket.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: `(async () => JSON.stringify(await (${expression})))().catch((e) => 'Failed: ' + e)`, awaitPromise: true } }));
      });
    const questions = [
      `navigator.userAgent`,
      `fetch('https://sbm-chi.vercel.app/updates/latest.json', { cache: 'no-store' }).then((r) => r.text())`,
      `Capacitor.Plugins.Phone.info()`,
      `Capacitor.Plugins.CapacitorUpdater.getNextBundle()`,
      `Capacitor.Plugins.CapacitorUpdater.list()`,
      `Capacitor.Plugins.CapacitorUpdater.current()`,
      `fetch('https://sbm-chi.vercel.app/updates/latest.json').then((r) => r.json()).then((l) => Capacitor.Plugins.CapacitorUpdater.download({ url: 'https://sbm-chi.vercel.app' + l.file, version: l.version, checksum: l.checksum }))`,
    ];
    for (const [i, q] of questions.entries()) console.log(q.slice(0, 90), '\n  ', await Promise.race([ask(q, i + 1), wait(40_000, 'no answer')]));
    socket.close();
  } catch (error) {
    console.log('Could not ask the page:', error);
  }
}

const open = async () => {
  shell(`am force-stop ${APP}`);
  shell(`am start -W -n ${APP}/.MainActivity`);
  await see('Welcome back');
};
/** What the updater wrote down about the pages in use and the next ones. */
const settings = () => shell(`cat /data/data/${APP}/shared_prefs/CapWebViewSettings.xml`);
const path = () => settings().match(/name="serverBasePath">([^<]*)</)?.[1] || 'public';
const online = (on) => shell(`svc wifi ${on ? 'enable' : 'disable'}; svc data ${on ? 'enable' : 'disable'}`);

// The connection drops while it starts over as root, and now and then before that.
for (let tries = 1; tries <= 10; tries++) {
  try {
    adb('root');
    adb('wait-for-device');
    if (shell('id -u') === '0') break;
  } catch (error) {
    if (tries === 10) throw error;
  }
  await wait(3000);
}
shell('wm size 720x1600; wm density 320');

adb('install', old);
await open();
picture('11-1-first');
if (path().includes('versions')) throw new Error(`Starts with pages from elsewhere: ${path()}`);
say('installs, and opens with the pages it came with');

const live = await (await fetch('https://sbm-chi.vercel.app/updates/latest.json')).json();
// "next" is set once the pages are whole and checked. Before that, closing the app would stop the download.
await until(`${live.version} fetched`, () => settings().includes(live.version) && /name="nextVersion">(?!builtin)[^<]+</.test(settings()), 150);
// They are put in place while nobody is looking: as soon as someone leaves the app.
shell('input keyevent KEYCODE_HOME');
await until('the new pages in place', () => path().includes('versions'), 30);
const fetched = path();
await open();
// Pages that do not say within ten seconds that they work are thrown out again.
await wait(12_000);
await see('Welcome back');
if (path() !== fetched) throw new Error('Went back to the old pages');
picture('11-2-fetched');
say(`fetches ${live.version} from the website, and keeps it at the next start`);

online(false);
await open();
picture('11-3-offline');
online(true);
say('opens without internet');

adb('install', '-r', newer);
await open();
const version = shell(`dumpsys package ${APP}`).match(/versionName=(\S+)/)[1];
if (path() === fetched) throw new Error('Kept pages that are older than the new app');
say(`takes ${version} over the old one, and uses its pages`);

const crashes = shell('logcat -d -b crash');
if (crashes.includes(APP)) throw new Error(crashes.slice(0, 4000));
say('nothing crashed on the way');

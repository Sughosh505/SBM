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

const open = async () => {
  shell(`am force-stop ${APP}`);
  shell(`am start -W -n ${APP}/.MainActivity`);
  await see('Welcome back');
};
/** What the updater wrote down about the pages in use and the next ones. */
const settings = () => shell(`cat /data/data/${APP}/shared_prefs/CapWebViewSettings.xml`);
const path = () => settings().match(/name="serverBasePath">([^<]*)</)?.[1] ?? 'public';
const online = (on) => shell(`svc wifi ${on ? 'enable' : 'disable'}; svc data ${on ? 'enable' : 'disable'}`);

adb('root');
adb('wait-for-device');
shell('wm size 720x1600; wm density 320');

adb('install', old);
await open();
picture('11-1-first');
if (path().includes('versions')) throw new Error(`Starts with pages from elsewhere: ${path()}`);
say('installs, and opens with the pages it came with');

const live = await (await fetch('https://sbm-chi.vercel.app/updates/latest.json')).json();
await until(`${live.version} fetched`, () => settings().includes(live.version), 90);
await open();
const fetched = path();
if (!fetched.includes('versions')) throw new Error(`Still on its own pages: ${fetched}`);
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

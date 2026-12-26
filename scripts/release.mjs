// Signs the app that GitHub built, so that phones install it and take it as the next version of the one
// they have. The key never leaves the folder `private`, which is not in the repository.
//
//   node scripts/release.mjs app-release-unsigned.apk            signs it into private/SBM-1.0.N.apk
//   node scripts/release.mjs app-release-unsigned.apk --new-key  the same, and makes the key first
//
// It needs Java, and apksigner and aapt from Android's build tools (ANDROID_HOME) or from the system.
// Whoever loses the key can make a new one, but every phone then has to remove SBM before installing.
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const APP = 'app.sbm.daily';
const args = process.argv.slice(2);
const apk = args.find((a) => !a.startsWith('--')) ?? 'android/app/build/outputs/apk/release/app-release-unsigned.apk';
const home = resolve(process.env.SBM_KEYS ?? 'private');
const key = join(home, 'sbm.p12');
const password = join(home, 'sbm-password.txt');

const stop = (why) => {
  console.error(why);
  process.exit(1);
};
const run = (command, ...rest) => execFileSync(command, rest, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });

/** Android's newest build tools, or null when the system has its own. */
function buildTools() {
  const all = join(process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT ?? '', 'build-tools');
  if (!process.env.ANDROID_HOME && !process.env.ANDROID_SDK_ROOT) return null;
  const newest = existsSync(all) && readdirSync(all).toSorted((a, b) => b.localeCompare(a, 'en', { numeric: true }))[0];
  return newest ? join(all, newest) : null;
}
const tools = buildTools();
const aapt = (...rest) => run(tools ? join(tools, 'aapt') : 'aapt', ...rest);
const apksigner = (...rest) => (tools ? run('java', '-jar', join(tools, 'lib/apksigner.jar'), ...rest) : run('apksigner', ...rest));

if (!existsSync(apk)) stop(`There is no ${apk}. Download "app" from the Android workflow on GitHub and unpack it.`);
const about = aapt('dump', 'badging', apk);
const [, name, code, version] = about.match(/package: name='([^']+)' versionCode='(\d+)' versionName='([^']+)'/) ?? [];
if (name !== APP) stop(`This is ${name}, not ${APP}.`);
if (/^application-debuggable/m.test(about)) stop('This is a copy for testing. Anyone with a cable could read it.');
if (version !== `1.0.${code}`) stop(`The version ${version} does not belong to the number ${code}. Build it as the workflow does.`);

if (args.includes('--new-key')) {
  if (existsSync(key)) stop(`There is a key already: ${key}. A new one would lock every phone out of updates.`);
  mkdirSync(home, { recursive: true });
  writeFileSync(password, randomBytes(24).toString('base64url') + '\n', { mode: 0o600 });
  run('keytool', '-genkeypair', '-keystore', key, '-storetype', 'PKCS12', '-storepass:file', password, '-alias', 'sbm', '-keyalg', 'RSA', '-keysize', '4096', '-validity', '20000', '-dname', 'CN=SBM');
}
if (!existsSync(key) || !existsSync(password)) stop(`The key is not in ${home}. Put sbm.p12 and sbm-password.txt there. Only for the very first release: --new-key`);

const signed = join(home, `SBM-${version}.apk`);
apksigner('sign', '--ks', key, '--ks-key-alias', 'sbm', '--ks-pass', `file:${password}`, '--min-sdk-version', '26', '--out', signed, apk);
const seen = apksigner('verify', '--min-sdk-version', '26', '--print-certs', signed);
console.log(`${signed}\nKey ${seen.match(/SHA-256 digest: (\w+)/)[1]}`);

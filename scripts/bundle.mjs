// Packs the finished pages for the Android app, which fetches them from the website and starts with
// them the next time. Runs after `npm run build`, on Vercel with every deployment.
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { zipSync } from 'fflate';
import { version } from './version.mjs';

if (!process.env.DATABASE_URL) {
  console.log('No database, so these pages can only be tried. The app gets none of them.');
  process.exit(0);
}

const dist = process.argv[2] ?? 'dist';
const files = readdirSync(dist, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => join(f.parentPath, f.name));
const zip = zipSync(Object.fromEntries(files.map((f) => [relative(dist, f).split(sep).join('/'), readFileSync(f)])));

const { level } = JSON.parse(readFileSync('capacitor.config.json', 'utf8')).plugins.Phone;
const file = `/updates/${version}.zip`;
mkdirSync(join(dist, 'updates'), { recursive: true });
writeFileSync(join(dist, file), zip);
writeFileSync(
  join(dist, 'updates/latest.json'),
  JSON.stringify({ version, file, checksum: createHash('sha256').update(zip).digest('hex'), level }),
);
console.log(`${version} for the app: ${files.length} files, ${Math.round(zip.length / 1024)} KB`);

// One version for the pages and the app: 1.0.N, where N counts the minutes from the start of 2026 to
// the commit. It only goes up, and a commit has the same one wherever it is built. src/domain/version.ts
// turns it back into a date.
import { execFileSync } from 'node:child_process';

function committed() {
  try {
    const seconds = execFileSync('git', ['log', '-1', '--format=%ct'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return Number(seconds) * 1000;
  } catch {
    // No git here. Now is later than the commit, so it still counts as newer than what came before.
    return Date.now();
  }
}

export const build = Math.floor((committed() - Date.UTC(2026, 0, 1)) / 60_000);
export const version = `1.0.${build}`;

// For the Android build: `node scripts/version.mjs >> "$GITHUB_ENV"`.
if (process.argv[1]?.endsWith('version.mjs')) console.log(`SBM_VERSION=${version}\nSBM_VERSION_CODE=${build}`);

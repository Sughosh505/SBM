// Runs the type check, linter and unit tests side by side and fails if any of them fails.
import { spawn } from 'node:child_process';

const jobs = ['typecheck', 'lint', 'test'];
const run = (name) =>
  new Promise((resolve) => {
    const started = Date.now();
    let output = '';
    const child = spawn('npm', ['run', '--silent', name], { shell: true });
    child.stdout.on('data', (d) => (output += d));
    child.stderr.on('data', (d) => (output += d));
    child.on('close', (code) => resolve({ name, code, output, seconds: (Date.now() - started) / 1000 }));
  });

const results = await Promise.all(jobs.map(run));
for (const { name, code, output, seconds } of results) {
  console.log(`\n${code === 0 ? 'PASS' : 'FAIL'} ${name} (${seconds.toFixed(1)}s)`);
  if (code !== 0 || name === 'test') console.log(output.trim());
}
process.exit(results.some((r) => r.code !== 0) ? 1 : 0);

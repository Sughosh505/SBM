import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { spring } from 'motion';
import { expect, it } from 'vitest';
import * as springs from './springs';

const doc = readFileSync('docs/motion.md', 'utf8');

it('moves with the springs in docs/motion.md', () => {
  const written = Object.fromEntries([...doc.matchAll(/^\| ([A-Z][a-z]+) \| (\d+), (\d+) \|/gm)].map((m) => [m[1]!.toUpperCase(), [Number(m[2]), Number(m[3])]]));
  const { OUT, ...used } = springs;
  expect(Object.fromEntries(Object.entries(used).map(([k, s]) => [k, [s.stiffness, s.damping]]))).toEqual(written);
  expect(readFileSync('src/styles/tokens.css', 'utf8')).toContain(`--ease-out: cubic-bezier(${OUT.join(', ')})`);
});

it('draws the same springs as curves for the browser to play', () => {
  const css = readFileSync('src/styles/tokens.css', 'utf8');
  const { OUT: _, ...used } = springs;
  for (const [name, s] of Object.entries(used)) {
    const [, time, curve] = /^(\d+ms) (.*)$/.exec(String(spring({ ...s, keyframes: [0, 1] })))!;
    expect(css).toContain(`--ease-${name.toLowerCase()}: ${curve};`);
    expect(css).toContain(`--time-${name.toLowerCase()}: ${time};`);
  }
});

it('has no other spring, except where a finger lets go of the ruler', () => {
  const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f));
  const own = files.filter((f) => /stiffness/.test(readFileSync(join('src', f), 'utf8'))).map((f) => f.replaceAll('\\', '/'));
  expect(own.toSorted()).toEqual(['features/checkin/Glass.tsx', 'ui/Ruler.tsx', 'ui/springs.test.ts', 'ui/springs.ts']);
});

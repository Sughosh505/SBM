import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Colours and fonts are agreed, not invented: this file fails when the theme, its document and the
// code stop saying the same thing. The numbers behind "readable" are WCAG 2.2 AA.

const css = readFileSync('src/styles/tokens.css', 'utf8');
const doc = readFileSync('docs/design.md', 'utf8');

const tokens = Object.fromEntries([...css.matchAll(/--color-([a-z-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1]!, m[2]!]));
const documented = Object.fromEntries(
  [...doc.matchAll(/^\| [A-Z][a-z]+ \| `(#[0-9a-f]{6})` \| `([a-z-]+)` \|/gm)].map((m) => [m[2]!, m[1]!]),
);

const parts = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
function luminance(hex: string): number {
  const [r, g, b] = parts(hex).map((n) => (n / 255 <= 0.03928 ? n / 255 / 12.92 : ((n / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].toSorted((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}
const over = (hex: string, ground: string, share: number) => {
  const under = parts(ground);
  return `#${parts(hex)
    .map((n, i) => Math.round(n * share + under[i]! * (1 - share)).toString(16).padStart(2, '0'))
    .join('')}`;
};

const t = (name: string) => tokens[name]!;
const GROUNDS = ['page', 'tile', 'raised'];
const PILLARS = ['steps', 'sleep', 'exercise', 'food'];

describe('colours', () => {
  it('are exactly the ones in docs/design.md', () => {
    expect(Object.keys(tokens)).toHaveLength(14);
    expect(documented).toEqual(tokens);
  });
  it('come from the canvas the owner picked, except the grounds for glass on black and the one for faults', () => {
    const canvas = readFileSync('design/canvases.html', 'utf8').split('/* 5 Graphite */')[1]!;
    const invented = Object.keys(tokens).filter((name) => !canvas.includes(t(name)));
    expect(invented).toEqual(['page', 'tile', 'raised', 'line', 'fault']);
  });
  it('for words read at 4.5 to 1 or better on every ground', () => {
    for (const word of ['text', 'soft', 'quiet', 'fault']) {
      for (const ground of GROUNDS) expect([word, ground, contrast(t(word), t(ground)) >= 4.5]).toEqual([word, ground, true]);
    }
    expect(contrast(t('steps-ink'), t('steps'))).toBeGreaterThan(4.5);
    expect(contrast(t('page'), t('text'))).toBeGreaterThan(4.5);
  });
  it('for marks and edges stand out at 3 to 1 or better', () => {
    for (const mark of [...PILLARS, 'edge']) {
      for (const ground of [...GROUNDS, 'line']) expect([mark, ground, contrast(t(mark), t(ground)) >= 3]).toEqual([mark, ground, true]);
    }
  });
  it('for words read at 4.5 to 1 or better on every part of a pane of glass', () => {
    const share = (name: string) => Number(css.match(new RegExp(`--glass-${name}: (\\d+)%`))![1]) / 100;
    const bright = over(t('text'), t('page'), share('bright'));
    const lit = PILLARS.map((p) => over(t(p), over(t('text'), t('page'), share('dark')), share('glow')));
    // The brightest thing that can pass under floating glass is the light button.
    const floating = over(t('text'), over(t('text'), t('page'), share('through')), share('dark'));
    for (const word of ['text', 'soft', 'quiet', 'fault']) {
      for (const ground of [bright, ...lit]) expect([word, ground, contrast(t(word), ground) >= 4.5]).toEqual([word, ground, true]);
    }
    for (const word of ['text', 'soft', 'quiet']) expect([word, floating, contrast(t(word), floating) >= 4.5]).toEqual([word, floating, true]);
    for (const mark of PILLARS) {
      for (const ground of [bright, ...lit]) expect([mark, ground, contrast(t(mark), ground) >= 3]).toEqual([mark, ground, true]);
    }
  });
  it('for days gone by are the pillar at 60%, and still stand out', () => {
    for (const pillar of PILLARS) {
      expect(css).toContain(`--color-${pillar}-dim: color-mix(in srgb, var(--color-${pillar}) 60%, var(--color-tile));`);
      const dim = over(t(pillar), t('tile'), 0.6);
      for (const ground of ['page', 'tile']) expect([pillar, ground, contrast(dim, t(ground)) >= 3]).toEqual([pillar, ground, true]);
    }
  });
});

const files = readdirSync('src', { recursive: true, encoding: 'utf8' })
  .filter((f) => /\.(tsx?|css)$/.test(f) && !/\.test\.ts$|tokens\.css$/.test(f))
  .map((f) => ({ name: f, text: readFileSync(join('src', f), 'utf8') }));

describe('the code', () => {
  it('has no colour of its own', () => {
    const stray = files.filter((f) => /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|oklch)\(/i.test(f.text)).map((f) => f.name);
    expect(stray).toEqual([]);
    const known = Object.values(tokens);
    for (const file of ['index.html', 'public/icon.svg']) {
      for (const [hex] of readFileSync(file, 'utf8').matchAll(/#[0-9a-f]{6}/gi)) expect(known).toContain(hex.toLowerCase());
    }
  });
  it('uses the two agreed fonts, in three weights', () => {
    const fonts = [...css.matchAll(/--font-(?:sans|mono): '([^']+)'/g)].map((m) => m[1]);
    expect(fonts).toEqual(['Geist Variable', 'Geist Mono Variable']);
    const loaded = files.flatMap((f) => [...f.text.matchAll(/@fontsource[^/]*\/([a-z-]+)/g)].map((m) => m[1]));
    expect(loaded).toEqual(['geist', 'geist-mono']);
    const heavy = files.filter((f) => /\bfont-(thin|extralight|light|bold|extrabold|black)\b/.test(f.text)).map((f) => f.name);
    expect(heavy).toEqual([]);
  });
});

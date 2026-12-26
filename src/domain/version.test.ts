import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { build, version } from '../../scripts/version.mjs';
import { isNewer, versionDate } from './version';

describe('versions', () => {
  it('say when they were made', () => {
    expect(versionDate('1.0.0').toISOString()).toBe('2026-01-01T00:00:00.000Z');
    expect(versionDate('1.0.1441').toISOString()).toBe('2026-01-02T00:01:00.000Z');
  });
  it('come from the last commit', () => {
    const seconds = Number(execFileSync('git', ['log', '-1', '--format=%ct'], { encoding: 'utf8' }));
    expect(versionDate(version).getTime()).toBe(Math.floor(seconds / 60) * 60_000);
    expect(build).toBeGreaterThan(500_000);
  });
  it('are compared by their number, not letter by letter', () => {
    expect(isNewer('1.0.1000', '1.0.999')).toBe(true);
    expect(isNewer('1.0.999', '1.0.1000')).toBe(false);
    expect(isNewer('1.0.999', '1.0.999')).toBe(false);
  });
  it('that cannot be read are never newer', () => {
    for (const odd of ['', 'builtin', '1.0', 'x.y.z']) expect(isNewer(odd, '1.0.0')).toBe(false);
  });
});

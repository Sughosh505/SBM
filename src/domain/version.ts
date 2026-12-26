// A version is 1.0.N, where N counts the minutes from the start of 2026 to the commit it was built
// from. scripts/version.mjs makes them.
const START = Date.UTC(2026, 0, 1);

const minutes = (version: string) => Number(version.split('.')[2]) || 0;

export const isNewer = (a: string, b: string): boolean => minutes(a) > minutes(b);

/** When this version was made. */
export const versionDate = (version: string): Date => new Date(START + minutes(version) * 60_000);

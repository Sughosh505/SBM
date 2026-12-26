// The ports of this copy of the project. A second copy, such as a git worktree, runs next to the
// first when it has a number of its own: SBM_COPY=1 moves every port by 100, SBM_COPY=2 by 200.
const shift = 100 * Number(process.env.SBM_COPY ?? 0);

/** The server with its test database. */
export const DB_PORT = 55321 + shift;
/** `npm run dev`. */
export const DEV_PORT = 5280 + shift;
/** The build that the browser tests make for themselves. */
export const TEST_PORT = 5281 + shift;

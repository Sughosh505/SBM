/** How things move, as agreed in docs/motion.md. Only the ruler has springs of its own. */

/** Tiles, bars, sheets, things that change place. */
export const MOVE = { type: 'spring', stiffness: 380, damping: 34 } as const;
/** What a finger just chose: tabs, choices, weeks. */
export const SNAP = { type: 'spring', stiffness: 480, damping: 40 } as const;
/** Stars, ticks, small things that appear. */
export const POP = { type: 'spring', stiffness: 420, damping: 16 } as const;
/** Large areas that fill up: the finish, the glass, the moon. */
export const FILL = { type: 'spring', stiffness: 120, damping: 20 } as const;
/** `--ease-out`, for fades and lines that draw themselves. */
export const OUT = [0.16, 1, 0.3, 1] as const;

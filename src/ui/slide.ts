import type { CSSProperties } from 'react';

/** Where a `slide` (app.css) stands, and with `from` where it starts. Both are CSS lengths, a share of its own size in %. */
export const slideX = (to: string, from?: string) => ({ '--x': to, '--x0': from }) as CSSProperties;
export const slideY = (to: string, from?: string) => ({ '--y': to, '--y0': from }) as CSSProperties;
/** Switches the start on or off: `data-fresh` is there, or it is not. */
export const fresh = (on: boolean) => ({ 'data-fresh': on ? '' : undefined });

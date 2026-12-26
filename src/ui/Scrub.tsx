import { clsx } from 'clsx';
import { useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { nearest } from '@/domain/chart';
import { tap } from '@/native/haptics';

/** Moved sideways this far, a finger reads the chart. Less than that is a tap, or the page scrolling. */
const SLIDE = 8;

interface Props {
  label: string;
  /** Read aloud: what is chosen now. */
  valueText: string;
  /** Where every day stands, from 0 at the left to 1 at the right. */
  places: number[];
  at: number | null;
  onAt: (at: number | null) => void;
  className?: string;
  children: ReactNode;
}

/**
 * A whole chart to slide a finger along, or to tap. The same place again lets go of it. A real range
 * input lies on top, so the keyboard and screen readers work it like any other slider.
 */
export function Scrub({ label, valueText, places, at, onAt, className, children }: Props) {
  const down = useRef<{ x: number; sliding: boolean } | null>(null);
  const last = places.length - 1;
  const spot = (e: PointerEvent) => {
    const box = e.currentTarget.getBoundingClientRect();
    return nearest(places, (e.clientX - box.left) / box.width);
  };
  const go = (to: number | null) => {
    if (to === at) return;
    tap();
    onAt(to);
  };
  const key = (e: KeyboardEvent) => {
    const steps: Record<string, number | null> = {
      ArrowLeft: at === null ? last : Math.max(0, at - 1),
      ArrowDown: at === null ? last : Math.max(0, at - 1),
      ArrowRight: at === null ? 0 : Math.min(last, at + 1),
      ArrowUp: at === null ? 0 : Math.min(last, at + 1),
      Home: 0,
      End: last,
      Escape: null,
    };
    if (!(e.key in steps)) return;
    e.preventDefault();
    go(steps[e.key]!);
  };
  return (
    <div
      onPointerDown={(e) => {
        down.current = { x: e.clientX, sliding: false };
      }}
      onPointerMove={(e) => {
        const d = down.current;
        if (!d) return;
        if (!d.sliding) {
          if (Math.abs(e.clientX - d.x) < SLIDE) return;
          d.sliding = true;
          e.currentTarget.setPointerCapture(e.pointerId);
        }
        go(spot(e));
      }}
      onPointerUp={(e) => {
        const d = down.current;
        down.current = null;
        if (!d || d.sliding) return;
        const to = spot(e);
        go(to === at ? null : to);
      }}
      onPointerCancel={() => {
        down.current = null;
      }}
      style={{ touchAction: 'pan-y' }}
      className={clsx('relative cursor-pointer rounded-field -outline-offset-3 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-text', className)}
    >
      <div aria-hidden>{children}</div>
      {/* As large as the chart, so exploring by touch with a screen reader finds it. */}
      <input
        type="range"
        min={0}
        max={last}
        value={at ?? last}
        aria-label={label}
        aria-valuetext={valueText}
        onChange={(e) => go(Number(e.target.value))}
        onKeyDown={key}
        className="pointer-events-none absolute inset-0 m-0 size-full opacity-0"
      />
    </div>
  );
}

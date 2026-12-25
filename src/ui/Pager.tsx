import { clsx } from 'clsx';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { useEffect, useRef, type ReactNode } from 'react';
import { tap } from '@/native/haptics';
import { SNAP } from './springs';

/** Dragged or flicked this far, as a share of the page, moves on to the next one. */
const FAR = 0.25;

interface Props {
  /** Pages go back in time. 0 is now. */
  back: number;
  /** The oldest page. */
  last: number;
  onBack: (back: number) => void;
  children: (back: number) => ReactNode;
  className?: string;
}

/** Pages side by side that follow the finger and snap. One flick is one page. */
export function Pager({ back, last, onBack, children, className }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const at = useMotionValue(back);
  const x = useTransform(at, (v) => `${v * 100}%`);
  const from = useRef(0);
  const dragged = useRef(false);
  const still = useReducedMotion();

  useEffect(() => {
    if (still) {
      at.set(back);
      return;
    }
    const run = animate(at, back, SNAP);
    return () => run.stop();
  }, [back, still, at]);

  const pages = [back + 1, back, back - 1].filter((b) => b >= 0 && b <= last);
  return (
    <div ref={box} className={clsx('overflow-hidden', className)}>
      <motion.div
        style={{ x, touchAction: 'pan-y' }}
        className="relative"
        onPointerDownCapture={() => {
          dragged.current = false;
        }}
        onClickCapture={(e) => {
          // Letting go after a swipe is not a tap on what happens to be under the finger.
          if (!dragged.current) return;
          e.preventDefault();
          e.stopPropagation();
        }}
        onPanStart={() => {
          dragged.current = true;
          from.current = at.get();
        }}
        onPan={(_, info) => {
          const to = from.current + info.offset.x / box.current!.clientWidth;
          const over = to < 0 ? to : to > last ? to - last : 0;
          at.set(to - over * 0.7);
        }}
        onPanEnd={(_, info) => {
          const aimed = at.get() + (info.velocity.x / box.current!.clientWidth) * 0.18 - back;
          const to = Math.min(last, Math.max(0, back + (aimed > FAR ? 1 : aimed < -FAR ? -1 : 0)));
          if (to !== back) {
            tap();
            onBack(to);
          } else animate(at, back, SNAP);
        }}
      >
        {pages.map((b) => (
          <div key={b} inert={b !== back} aria-hidden={b !== back || undefined} className={clsx('top-0 w-full', b === back ? 'relative' : 'absolute')} style={{ left: `${-b * 100}%` }}>
            {children(b)}
          </div>
        ))}
      </motion.div>
    </div>
  );
}

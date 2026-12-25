import { CaretLeftIcon, XIcon } from '@phosphor-icons/react';
import { clsx } from 'clsx';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, type ReactNode } from 'react';
import { IconButton } from './Button';

interface Props {
  /** Counting from 0. */
  step: number;
  total: number;
  /** Changes with every question, so each one slides in on its own. */
  id: string;
  /** Which way the last move went. */
  direction: 1 | -1;
  onBack?: () => void;
  onClose?: () => void;
  footer: ReactNode;
  children: ReactNode;
}

/** One question per screen: progress on top, the answer in the middle, the way on at the bottom. */
export function Flow({ step, total, id, direction, onBack, onClose, footer, children }: Props) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-(--edge-top) pb-(--edge-bottom)">
      <header className="-mx-2 flex h-14 items-center justify-between">
        {onBack ? (
          <IconButton label="Back" onClick={onBack}>
            <CaretLeftIcon weight="bold" />
          </IconButton>
        ) : (
          <span className="size-12" />
        )}
        <progress className="sr-only" aria-label={`Question ${step + 1} of ${total}`} value={step + 1} max={total} />
        <div aria-hidden className="flex gap-1.25">
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className="h-1.25 w-3 overflow-hidden rounded-full bg-line">
              <motion.span
                className="block size-full rounded-full bg-steps"
                initial={false}
                animate={{ x: i <= step ? '0%' : '-101%' }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              />
            </span>
          ))}
        </div>
        {onClose ? (
          <IconButton label="Close" onClick={onClose}>
            <XIcon weight="bold" />
          </IconButton>
        ) : (
          <span className="size-12" />
        )}
      </header>
      <div className="relative flex flex-1 flex-col">
        <AnimatePresence mode="popLayout" initial={false} custom={direction}>
          <motion.div
            key={id}
            custom={direction}
            variants={{
              enter: (d: number) => ({ x: d * 56, opacity: 0 }),
              rest: { x: 0, opacity: 1 },
              leave: (d: number) => ({ x: d * -56, opacity: 0 }),
            }}
            initial="enter"
            animate="rest"
            exit="leave"
            transition={{ type: 'spring', stiffness: 420, damping: 42, opacity: { duration: 0.16 } }}
            className="flex w-full flex-1 flex-col"
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </div>
      <footer className="flex flex-col gap-2 pt-4">{footer}</footer>
    </div>
  );
}

/** The question itself. It takes focus when it appears, so a screen reader reads it out. */
export function QuestionTitle({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return (
    <h1 ref={ref} tabIndex={-1} className={clsx('pt-5 text-3xl leading-tight font-semibold tracking-tight', className)}>
      {children}
    </h1>
  );
}

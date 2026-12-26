import { XIcon } from '@phosphor-icons/react';
import { clsx } from 'clsx';
import { AnimatePresence, motion, useDragControls, useIsPresent } from 'motion/react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { useBack } from '@/app/back';
import { IconButton } from './Button';
import { MOVE } from './springs';

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}

/** A sheet from the bottom edge. Drag its top down, tap outside, or go back to close it. */
export function Sheet({ open, ...rest }: Props) {
  return <AnimatePresence>{open && <Panel {...rest} />}</AnimatePresence>;
}

function Panel({ onClose, title, children, footer }: Omit<Props, 'open'>) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const drag = useDragControls();
  const id = useId();
  useBack(onClose);
  useEffect(() => {
    const el = dialog.current!;
    if (!el.open) el.showModal();
    heading.current?.focus({ preventScroll: true });
    return () => el.close();
  }, []);

  // The page works again the moment the sheet starts to leave. Until its slide is over the dialog
  // stays on screen, but no longer as a modal one.
  const present = useIsPresent();
  useEffect(() => {
    if (present) return;
    const el = dialog.current!;
    el.close();
    el.setAttribute('open', '');
  }, [present]);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className={clsx(
        'fixed inset-0 z-50 m-0 size-full max-h-none max-w-none overflow-clip bg-transparent text-text backdrop:bg-transparent',
        !present && 'pointer-events-none',
      )}
    >
      <motion.button
        type="button"
        tabIndex={-1}
        aria-hidden
        onClick={onClose}
        className="absolute inset-0 size-full cursor-default bg-page/75"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
      />
      <motion.section
        drag="y"
        dragListener={false}
        dragControls={drag}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.7 }}
        onDragEnd={(_, info) => {
          if (info.offset.y > 120 || info.velocity.y > 600) onClose();
        }}
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={MOVE}
        className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[88dvh] max-w-md flex-col rounded-t-sheet glass-over after:absolute after:inset-x-0 after:top-full after:h-8 after:bg-page"
      >
        <header onPointerDown={(e) => drag.start(e)} style={{ touchAction: 'none' }} className="shrink-0 cursor-grab px-5 pt-3">
          <span aria-hidden className="mx-auto block h-1.25 w-10 rounded-full bg-edge" />
          <div className="mt-2 flex items-center justify-between gap-3">
            <h2 ref={heading} id={id} tabIndex={-1} className="text-xl leading-tight font-semibold tracking-tight">
              {title}
            </h2>
            <IconButton label="Close" onClick={onClose} className="-mr-2">
              <XIcon weight="bold" />
            </IconButton>
          </div>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-1 pb-(--edge-bottom)">{children}</div>
        {footer && <footer className="shrink-0 px-5 pt-3 pb-(--edge-bottom)">{footer}</footer>}
      </motion.section>
    </dialog>
  );
}

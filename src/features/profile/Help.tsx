import { ArrowRightIcon, CaretDownIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useMe } from '@/data/me';
import { MOVE } from '@/ui/springs';
import { answers, type Answer } from './answers';
import { SubPage } from './parts';

/** Questions people ask, one open at a time. The open one is in the address, so it can be linked to. */
export function Help() {
  const { targets } = useMe();
  const navigate = useNavigate();
  const { hash } = useLocation();
  const toggle = (id: string) => navigate({ hash: hash === `#${id}` ? '' : id }, { replace: true, preventScrollReset: true });

  return (
    <SubPage title="Help">
      <ul className="mt-5 flex flex-col gap-2.5">
        {answers(targets).map((a) => (
          <Question key={a.id} answer={a} open={hash === `#${a.id}`} onToggle={() => toggle(a.id)} />
        ))}
      </ul>
    </SubPage>
  );
}

function Question({ answer, open, onToggle }: { answer: Answer; open: boolean; onToggle: () => void }) {
  const content = `answer-${answer.id}`;
  return (
    <motion.li id={answer.id} layout transition={MOVE} style={{ borderRadius: 24 }} className="scroll-mt-3 overflow-hidden bg-tile">
      <motion.h2 layout="position" transition={MOVE}>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={open ? content : undefined}
          onClick={onToggle}
          className="flex min-h-17 w-full items-center gap-4 px-5 py-3 text-left focus-visible:-outline-offset-3"
        >
          <span className="min-w-0 flex-1 text-lg leading-snug font-semibold tracking-tight">{answer.question}</span>
          <motion.span animate={{ rotate: open ? 180 : 0 }} initial={false} transition={MOVE} className="shrink-0 text-quiet">
            <CaretDownIcon weight="bold" aria-hidden />
          </motion.span>
        </button>
      </motion.h2>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="content"
            id={content}
            layout="position"
            transition={MOVE}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { delay: 0.08, duration: 0.2 } }}
            exit={{ opacity: 0, transition: { duration: 0.08 } }}
            className="px-5 pb-4"
          >
            <p className="text-soft">{answer.text}</p>
            {answer.link && (
              <Link to={answer.link.to} className="press mt-1 flex min-h-12 items-center gap-2 font-medium underline decoration-edge underline-offset-4">
                {answer.link.label}
                <ArrowRightIcon weight="bold" aria-hidden />
              </Link>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

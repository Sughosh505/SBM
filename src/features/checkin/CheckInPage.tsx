import { ArrowRightIcon, CaretRightIcon, CheckIcon, XIcon } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { useBack } from '@/app/back';
import { grow, GROWS } from '@/app/grow';
import { useNow } from '@/app/now';
import { useWatch } from '@/app/PhoneLink';
import { useMe } from '@/data/me';
import { inTime } from '@/data/saver';
import { openDay } from '@/domain/day';
import { longDate } from '@/domain/format';
import { flow, type Draft, type QuestionId } from '@/domain/questions';
import { withWorkouts } from '@/domain/workouts';
import { Button, IconButton } from '@/ui/Button';
import { Flow, QuestionTitle } from '@/ui/Flow';
import { TONE } from '@/ui/tone';
import { Celebration } from './Celebration';
import { dropDraft, finish, follows, fromCheckIn, isKnown, keepDraft, loadDraft, shownValue, type Known, type Seen, type Working } from './draft';
import { answerText, QUESTION_TONE, SHORT } from './labels';
import { AmountStep, ChoiceStep } from './Steps';

type View = 'asking' | 'review' | 'editing' | 'saved';

/** The list opens where the person left it. */
const inSight = (row: HTMLLIElement | null) => row?.scrollIntoView({ block: 'center' });

export function CheckInPage() {
  const me = useMe();
  const now = useNow();
  const navigate = useNavigate();
  const { read } = useWatch();
  useEffect(() => void read(), [read]);
  // The day stays the same while this page is open, also when the clock passes 6 pm.
  const [day] = useState(() => openDay(now));
  const saved = me.history.byDay.get(day);
  const [working, setWorking] = useState<Working>(
    () => (saved ? fromCheckIn(saved) : loadDraft(me.profile.id, day)) ?? { day, answers: {}, typed: [], at: 'sleepMinutes' },
  );
  const [view, setView] = useState<View>(saved ? 'review' : 'asking');
  const [direction, setDirection] = useState<1 | -1>(1);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(false);
  const [onlyHere, setOnlyHere] = useState(false);
  /** The answer that was opened from the list, and whether it has been saved since. */
  const [edited, setEdited] = useState<{ id: QuestionId; saved: boolean } | null>(null);
  const changed = view === 'review' && edited?.saved ? edited.id : null;

  const targets = saved?.targets ?? me.targets;
  const seen: Seen = { watch: me.history.health.get(day), eaten: me.history.eaten.get(day) };
  /** With what the workouts say, which becomes an answer once the person has seen it and goes on. */
  const filled = withWorkouts(working.answers, seen.watch?.workouts);
  const questions = flow(filled);
  const index = Math.max(0, questions.findIndex((q) => q.id === working.at));
  const q = questions[index]!;

  const leave = () => navigate('/', grow('out', saved ? 'tile' : 'steps'));
  const back = () => {
    if (busy) return;
    if (view === 'editing') {
      setWorking(fromCheckIn(saved!));
      setView('review');
    } else if (view === 'asking' && index > 0) {
      setDirection(-1);
      update({ ...working, at: questions[index - 1]!.id });
    } else leave();
  };
  useBack(back);

  if (day < me.profile.firstDay) return <Navigate to="/" replace />;

  function update(next: Working) {
    setProblem(false);
    setWorking(next);
    if (!saved) keepDraft(me.profile.id, next);
  }
  const answer = (id: QuestionId, value: unknown) => {
    const typed = isKnown(id) ? [...new Set<Known>([...working.typed, id])] : working.typed;
    update({ ...working, answers: { ...working.answers, [id]: value }, typed });
  };

  /** The question that comes next. While editing, only one that still needs an answer. */
  const after = (answers: Draft) => {
    const path = flow(answers);
    if (view !== 'editing') return path[path.findIndex((p) => p.id === q.id) + 1];
    return path.find((p) => p.id !== q.id && (answers[p.id] ?? null) === null);
  };

  const value = q.kind === 'amount' ? shownValue(working, q, targets, seen) : filled[q.id];
  /** The answers with the one that is on screen, even when it was never touched. */
  const settled = { ...working, answers: { ...working.answers, [q.id]: value } };

  const next = async () => {
    const following = after(settled.answers);
    if (following) {
      setDirection(1);
      update({ ...settled, at: following.id });
      return;
    }
    const checkIn = finish(settled, targets, seen);
    if (!checkIn) return;
    setBusy(true);
    setProblem(false);
    try {
      const result = await inTime(me.save({ kind: 'checkin', checkIn }));
      setOnlyHere(result === 'offline');
      dropDraft(me.profile.id);
      setWorking(fromCheckIn(checkIn));
      setEdited(edited && { ...edited, saved: true });
      setView(view === 'editing' ? 'review' : 'saved');
    } catch {
      setProblem(true);
    }
    setBusy(false);
  };

  if (view === 'saved') return <Celebration day={day} onlyHere={onlyHere} onDone={(stars) => navigate('/', { state: { stars, day } })} />;

  if (view === 'review' && saved) {
    return (
      <main style={GROWS} className="mx-auto min-h-dvh max-w-md px-5 pt-(--edge-top) pb-(--edge-bottom)">
        <header className="-mx-2 flex h-14 items-center justify-end">
          <IconButton label="Close" onClick={leave}>
            <XIcon weight="bold" />
          </IconButton>
        </header>
        <QuestionTitle>Your answers</QuestionTitle>
        <p className="mt-2 text-soft">
          {longDate(day)}. Tap one to change it.
        </p>
        <ul className="mt-6 overflow-hidden rounded-tile glass">
          {questions.map((item) => (
            <li key={item.id} ref={item.id === changed ? inSight : undefined} className="relative border-line not-first:border-t">
              {item.id === changed && <span aria-hidden className="lit pointer-events-none absolute inset-0 bg-text/15" />}
              <button
                type="button"
                onClick={() => {
                  setDirection(1);
                  setEdited({ id: item.id, saved: false });
                  setWorking({ ...working, at: item.id });
                  setView('editing');
                }}
                className="press flex min-h-15 w-full items-center gap-3 px-5 py-3 text-left"
              >
                <span aria-hidden className={`h-5 w-1 shrink-0 rounded-full ${TONE[QUESTION_TONE(item.id)].fill}`} />
                <span className="flex flex-1 flex-wrap items-baseline justify-between gap-x-3">
                  <span className="text-soft">{SHORT[item.id]}</span>
                  <span className="font-semibold">{answerText(item.id, saved)}</span>
                </span>
                <CaretRightIcon weight="bold" className="shrink-0 text-quiet" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
        <Button look="light" className="mt-6" onClick={leave}>
          Done
        </Button>
      </main>
    );
  }

  const last = !after(settled.answers);
  const nothing = q.kind === 'amount' && value === 0 && !follows(working, q.id, seen);
  const label = last ? 'Save' : 'Next';

  return (
    <main style={GROWS}>
      <Flow
        step={index}
        total={questions.length}
        id={q.id}
        direction={direction}
        onBack={back}
        onClose={leave}
        footer={
          <>
            {problem && (
              <p role="alert" className="text-fault">
                That could not be saved. Try again in a minute.
              </p>
            )}
            <Button
              look={last ? 'main' : 'light'}
              busy={busy}
              disabled={value === undefined || value === null}
              icon={last ? <CheckIcon weight="bold" /> : <ArrowRightIcon weight="bold" />}
              onClick={() => void next()}
            >
              {nothing && !last ? 'None' : label}
            </Button>
          </>
        }
      >
        {q.kind === 'amount' ? (
          <AmountStep
            q={q}
            working={working}
            targets={targets}
            now={now}
            seen={seen}
            onChange={(v) => answer(q.id, v)}
            onFollow={() => update({ ...working, typed: working.typed.filter((t) => t !== q.id) })}
          />
        ) : (
          <ChoiceStep q={q} working={working} value={filled[q.id]} targets={targets} now={now} seen={seen} onChange={(v) => answer(q.id, v)} />
        )}
      </Flow>
    </main>
  );
}

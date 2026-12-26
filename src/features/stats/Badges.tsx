import { BowlFoodIcon, CheckIcon, MoonIcon, SneakerMoveIcon, StarIcon } from '@phosphor-icons/react';
import { clsx } from 'clsx';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { badges, type Badge } from '@/domain/badges';
import { toDay } from '@/domain/day';
import { useMe } from '@/data/me';
import { FILL, OUT } from '@/ui/springs';

const FACE: Record<string, ReactNode> = {
  first: <CheckIcon weight="bold" />,
  week: <span className="figure font-semibold">7</span>,
  month: <span className="figure font-semibold">30</span>,
  perfect: <StarIcon weight="fill" />,
  plate: <BowlFoodIcon weight="fill" />,
  rested: <MoonIcon weight="fill" />,
  walker: <SneakerMoveIcon weight="fill" />,
  hundred: <span className="figure text-2xl font-semibold">100</span>,
};

const key = (id: string) => `sbm.badges.${id}`;
function readSeen(id: string): string[] {
  try {
    const seen: unknown = JSON.parse(localStorage.getItem(key(id)) ?? '[]');
    return Array.isArray(seen) ? seen : [];
  } catch {
    return [];
  }
}

/** What was earned, and how far along the rest is. One that was earned since the last look flips over. */
export function Badges({ now }: { now: Date }) {
  const { profile, history } = useMe();
  const today = toDay(now);
  const all = useMemo(() => badges(history, today), [history, today]);
  const [seen] = useState(() => new Set(readSeen(profile.id)));
  const earned = all.filter((b) => b.earned);
  const fresh = earned.filter((b) => !seen.has(b.id)).map((b) => b.id);
  const ids = earned.map((b) => b.id).join();
  useEffect(() => {
    localStorage.setItem(key(profile.id), JSON.stringify(ids ? ids.split(',') : []));
  }, [profile.id, ids]);

  return (
    <section aria-labelledby="badges" className="mt-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 id="badges" className="text-xl leading-tight font-semibold tracking-tight">
          Badges
        </h2>
        <p className="text-quiet">
          {earned.length} of {all.length} earned
        </p>
      </div>
      <ul className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))] gap-2.5">
        {all.map((b) => (
          <li key={b.id} className="flex flex-col items-center rounded-tile bg-tile px-3 pt-5 pb-4 text-center">
            <Medal badge={b} order={fresh.indexOf(b.id)} />
            <h3 className="mt-3 leading-tight font-semibold">{b.name}</h3>
            <p className="mt-1 text-sm text-soft">{b.how}</p>
            <p className="mt-auto pt-1.5 text-sm text-quiet">{b.earned ? (fresh.includes(b.id) ? 'New' : 'Earned') : b.soFar}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

const PILLARS = ['stroke-sleep', 'stroke-steps', 'stroke-exercise', 'stroke-food'];

/** A quarter of the ring, less the gap to the next colour. */
const ARC = 0.21;

/** `order` is its turn among the new ones, or -1 when it is not new. */
export function Medal({ badge, order }: { badge: Badge; order: number }) {
  const still = useReducedMotion();
  const plays = order >= 0 && !still;
  const wait = Math.max(0, order) * 0.18;
  const once = { once: true, amount: 0.6 };
  return (
    <span aria-hidden className="block" style={{ perspective: 600 }}>
      <motion.span
        className="relative block size-22"
        initial={plays ? { rotateY: 180, scale: 0.6 } : false}
        whileInView={{ rotateY: 0, scale: 1 }}
        viewport={once}
        transition={{ ...FILL, delay: wait }}
      >
        <svg viewBox="0 0 88 88" className="size-full -rotate-90" fill="none">
          <circle cx="44" cy="44" r="34" className={badge.earned ? 'fill-raised' : undefined} />
          {badge.earned ? (
            PILLARS.map((tone, i) => {
              const arc = { cx: 44, cy: 44, r: 41, className: tone, strokeWidth: 4.5, strokeLinecap: 'round', transform: `rotate(${i * 90 + 7} 44 44)` } as const;
              return plays ? (
                <motion.circle
                  key={tone}
                  {...arc}
                  initial={{ pathLength: 0, opacity: 0 }}
                  whileInView={{ pathLength: ARC, opacity: 1 }}
                  viewport={once}
                  transition={{ duration: 0.55, ease: OUT, delay: wait + 0.45 + i * 0.1 }}
                />
              ) : (
                <circle key={tone} {...arc} pathLength={1} strokeDasharray={`${ARC} 1`} />
              );
            })
          ) : (
            <>
              <circle cx="44" cy="44" r="41" className="stroke-line" strokeWidth="4.5" />
              {badge.progress > 0 && <circle cx="44" cy="44" r="41" className="stroke-edge" strokeWidth="4.5" strokeLinecap="round" pathLength={1} strokeDasharray={`${badge.progress} 1`} />}
            </>
          )}
        </svg>
        <span className={clsx('absolute inset-0 grid place-content-center text-3xl leading-none', badge.earned ? 'text-text' : 'text-quiet')}>{FACE[badge.id]}</span>
        {plays && (
          <span className="absolute inset-2.5 overflow-hidden rounded-full">
            <motion.span className="absolute inset-y-0 w-6 -skew-x-12 bg-text/25" initial={{ x: -40 }} whileInView={{ x: 110 }} viewport={once} transition={{ duration: 0.8, delay: wait + 1, ease: 'easeInOut' }} />
          </span>
        )}
      </motion.span>
    </span>
  );
}

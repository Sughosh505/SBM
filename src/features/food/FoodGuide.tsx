import { BreadIcon, CaretDownIcon, CarrotIcon, CheeseIcon, CoffeeIcon, CookieIcon, CowIcon, DropIcon, type Icon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { useLocation } from 'react-router';
import { useMe } from '@/data/me';
import { formatNumber } from '@/domain/format';
import { GUIDES, guideInHash, type Guide, type GuideId } from '@/domain/guide';
import type { Targets } from '@/domain/types';
import { MOVE } from '@/ui/springs';
import { Portions, Tips } from './Portions';
import { SampleDay } from './SampleDay';

const ICON: Record<GuideId, Icon> = {
  protein: CheeseIcon,
  fiber: CarrotIcon,
  starch: BreadIcon,
  milk: CowIcon,
  fun: CookieIcon,
  water: DropIcon,
  drinks: CoffeeIcon,
};

/** The person's own goal. Milk and fun foods have a ceiling, not a goal to reach. */
function goalText(id: GuideId, t: Targets): string {
  if (id === 'drinks') return 'No goal';
  if (id === 'water') return `${formatNumber(t.water)} ${t.water === 1 ? 'litre' : 'litres'} a day`;
  return id === 'milk' || id === 'fun' ? `Up to ${formatNumber(t[id])} a day` : `${formatNumber(t[id])} a day`;
}

/** What one serving is, group by group, and a day that shows how it adds up. */
export function FoodGuide() {
  const { targets } = useMe();
  // A link such as /food#starch arrives with that group open.
  const linked = guideInHash(useLocation().hash);
  const [open, setOpen] = useState<ReadonlySet<GuideId>>(() => new Set(linked ? [linked] : []));
  const toggle = (id: GuideId) =>
    setOpen((was) => {
      const next = new Set(was);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <main className="mx-auto max-w-md px-5 pt-(--edge-top)">
      <h1 className="pt-4 text-2xl leading-tight font-semibold tracking-tight">Food guide</h1>
      <p className="mt-1.5 text-soft">Food is counted in servings, not calories. Tap a group to see what one serving is.</p>
      <ul className="mt-5 flex flex-col gap-2.5">
        {GUIDES.map((g) => (
          <Group key={g.id} guide={g} goal={goalText(g.id, targets)} open={open.has(g.id)} onToggle={() => toggle(g.id)} />
        ))}
      </ul>
      <motion.div layout="position" transition={MOVE}>
        <SampleDay />
      </motion.div>
    </main>
  );
}

/** Unfolds in place, and the groups below make room. */
function Group({ guide, goal, open, onToggle }: { guide: Guide; goal: string; open: boolean; onToggle: () => void }) {
  const Sign = ICON[guide.id];
  const content = `food-${guide.id}`;
  return (
    <motion.li id={guide.id} layout transition={MOVE} style={{ borderRadius: 24 }} className="overflow-hidden bg-tile">
      <motion.h2 layout="position" transition={MOVE}>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={open ? content : undefined}
          onClick={onToggle}
          className="flex min-h-17 w-full items-center gap-4 px-5 py-2.5 text-left focus-visible:-outline-offset-3"
        >
          <Sign weight="fill" className="shrink-0 text-2xl text-food" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="block text-lg leading-tight font-semibold tracking-tight">{guide.name}</span>
            <span className="block text-sm font-normal text-quiet">{goal}</span>
          </span>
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
            className="px-5 pt-1 pb-5"
          >
            <Portions guide={guide} />
            <h3 className="mt-4 mb-2.5 font-semibold">Good to know</h3>
            <Tips guide={guide} />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

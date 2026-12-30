import { BowlFoodIcon, ChartBarIcon, ForkKnifeIcon, HouseIcon, UserIcon } from '@phosphor-icons/react';
import { clsx } from 'clsx';
import { motion } from 'motion/react';
import { useState } from 'react';
import { Link } from 'react-router';
import { tap } from '@/native/haptics';
import { slideX } from '@/ui/slide';
import { POP } from '@/ui/springs';

export const TABS = [
  { to: '/', label: 'Home', Icon: HouseIcon },
  { to: '/meals', label: 'Meals', Icon: ForkKnifeIcon },
  { to: '/food', label: 'Food', Icon: BowlFoodIcon },
  { to: '/stats', label: 'Stats', Icon: ChartBarIcon },
  { to: '/profile', label: 'Profile', Icon: UserIcon },
] as const;

/** The white circle leaves with the tap itself. The page follows once it is built. */
export function TabBar({ at }: { at: number }) {
  const [{ page, aim }, setAim] = useState({ page: at, aim: at });
  if (page !== at) setAim({ page: at, aim: at });
  return (
    <nav aria-label="Main" className="fixed inset-x-5 bottom-(--edge-bottom) z-10 mx-auto flex max-w-sm rounded-full glass-over p-1.5">
      <span aria-hidden className="slide spring-snap absolute top-2 left-1.5 w-[calc((100%-0.75rem)/5)]" style={slideX(`${aim * 100}%`)}>
        <span className="mx-auto block size-10 rounded-full bg-text" />
      </span>
      {TABS.map(({ to, label, Icon }, i) => {
        const on = i === aim;
        return (
          <Link
            key={to}
            to={to}
            onClick={() => {
              tap();
              setAim({ page: at, aim: i });
            }}
            aria-current={i === at ? 'page' : undefined}
            className="relative flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-full pt-0.5 pb-1"
          >
            <motion.span
              initial={false}
              animate={{ scale: on ? [0.8, 1] : 1 }}
              transition={POP}
              className={clsx('grid size-10 place-content-center text-2xl', on ? 'text-page' : 'text-edge')}
            >
              <Icon weight={on ? 'fill' : 'regular'} aria-hidden />
            </motion.span>
            <span className={clsx('text-xs leading-tight', on ? 'font-medium text-text' : 'text-quiet')}>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

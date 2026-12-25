import { BowlFoodIcon, ChartBarIcon, HouseIcon, UserIcon } from '@phosphor-icons/react';
import { clsx } from 'clsx';
import { motion } from 'motion/react';
import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { tap } from '@/native/haptics';
import { POP, SNAP } from '@/ui/springs';

const TABS = [
  { to: '/', label: 'Home', Icon: HouseIcon },
  { to: '/food', label: 'Food', Icon: BowlFoodIcon },
  { to: '/stats', label: 'Stats', Icon: ChartBarIcon },
  { to: '/profile', label: 'Profile', Icon: UserIcon },
] as const;

/** The four main pages, with the bar to move between them. */
export function Shell() {
  const { pathname } = useLocation();
  const at = TABS.findIndex((t) => t.to === pathname);
  const [[last, way], setMove] = useState<[number, number]>([at, 0]);
  if (at !== last) setMove([at, at > last ? 1 : -1]);

  return (
    <>
      <motion.div
        key={pathname}
        initial={way ? { x: way * 32, opacity: 0 } : false}
        animate={{ x: 0, opacity: 1 }}
        transition={{ ...SNAP, opacity: { duration: 0.14 } }}
        className="overflow-x-clip pb-[calc(6.5rem+var(--edge-bottom))]"
      >
        <Outlet />
      </motion.div>
      <div aria-hidden className="pointer-events-none fixed inset-x-0 bottom-0 z-10 h-[calc(5rem+var(--edge-bottom))] bg-linear-to-t from-page from-35% to-transparent" />
      <nav aria-label="Main" className="fixed inset-x-5 bottom-(--edge-bottom) z-10 mx-auto flex max-w-sm rounded-full bg-tile p-1.5">
        {TABS.map(({ to, label, Icon }, i) => {
          const on = i === at;
          return (
            <Link
              key={to}
              to={to}
              onClick={tap}
              aria-current={on ? 'page' : undefined}
              className="flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-full pt-0.5 pb-1"
            >
              <span className="relative grid size-10 place-content-center text-2xl">
                {on && <motion.span layoutId="tab" transition={SNAP} className="absolute inset-0 rounded-full bg-text" />}
                <motion.span
                  initial={false}
                  animate={{ scale: on ? [0.8, 1] : 1 }}
                  transition={POP}
                  className={clsx('relative', on ? 'text-page' : 'text-edge')}
                >
                  <Icon weight={on ? 'fill' : 'regular'} aria-hidden />
                </motion.span>
              </span>
              <span className={clsx('text-xs leading-tight', on ? 'font-medium text-text' : 'text-quiet')}>{label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}

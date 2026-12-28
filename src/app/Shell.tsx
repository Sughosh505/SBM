import { Outlet, useLocation } from 'react-router';
import { Arrive } from '@/ui/Arrive';
import { TabBar, TABS } from './TabBar';
import { usePageWay } from './way';

/** The four main pages, with the bar to move between them. */
export function Shell() {
  const { pathname } = useLocation();
  const way = usePageWay();
  const at = TABS.findIndex((t) => t.to === pathname);

  return (
    <>
      <Arrive key={pathname} way={way} className="overflow-x-clip pb-[calc(6.5rem+var(--edge-bottom))]">
        <Outlet />
      </Arrive>
      <div aria-hidden className="pointer-events-none fixed inset-x-0 bottom-0 z-10 h-[calc(5rem+var(--edge-bottom))] bg-linear-to-t from-page to-transparent" />
      <TabBar at={at} />
    </>
  );
}

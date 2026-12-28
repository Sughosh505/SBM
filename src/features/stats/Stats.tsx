import { useSearchParams } from 'react-router';
import { useNow } from '@/app/now';
import { useWay } from '@/app/way';
import { Arrive } from '@/ui/Arrive';
import { Segmented } from '@/ui/Segmented';
import { Effort } from './Effort';
import { Progress } from './Progress';

/** How it is going: the days and weeks under Effort, weight and badges under Progress. */
export function Stats() {
  const [search, setSearch] = useSearchParams();
  const now = useNow();
  const view = search.get('view') === 'progress' ? 'progress' : 'effort';
  const way = useWay(view, (_, to) => (to === 'progress' ? 1 : -1));
  return (
    <main className="mx-auto max-w-md px-5 pt-(--edge-top)">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-2">
        <h1 className="text-2xl leading-tight font-semibold tracking-tight">Stats</h1>
        <Segmented
          legend="What to show"
          options={[
            { value: 'effort', label: 'Effort' },
            { value: 'progress', label: 'Progress' },
          ]}
          value={view}
          onChange={(to) => setSearch(to === 'progress' ? { view: to } : {}, { replace: true })}
        />
      </div>
      <Arrive key={view} way={way}>
        {view === 'effort' ? <Effort now={now} /> : <Progress now={now} />}
      </Arrive>
    </main>
  );
}

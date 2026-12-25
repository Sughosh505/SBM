import type { Guide } from '@/domain/guide';

/** What one serving is, food by food. */
export function Portions({ guide }: { guide: Guide }) {
  return (
    <>
      <p className="text-soft">{guide.lead}</p>
      <dl className="mt-3">
        {guide.portions.map((p) => (
          <div key={p.food} className="flex flex-wrap items-baseline justify-between gap-x-4 border-t border-line py-3">
            <dt className="font-medium">{p.food}</dt>
            <dd className="text-soft">
              {p.amount}
              {p.weight && <span className="text-quiet">, {p.weight}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}

export function Tips({ guide }: { guide: Guide }) {
  return (
    <ul className="flex list-disc flex-col gap-2.5 pl-5 text-soft marker:text-quiet">
      {guide.tips.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  );
}

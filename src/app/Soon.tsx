import { configured } from '@/data/client';
import { useMe } from '@/data/me';
import { signOut } from '@/data/session';
import { Button } from '@/ui/Button';

/** Stands in for a page until its module is built. */
export function Soon({ title }: { title: string }) {
  const { forget } = useMe();
  return (
    <main className="mx-auto flex max-w-md flex-col px-5 pt-(--edge-top)">
      <h1 className="pt-4 text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-soft">This page is being built.</p>
      {!configured && (
        <Button look="quiet" className="mt-8" onClick={() => (forget(), void signOut())}>
          Start the try-out again
        </Button>
      )}
    </main>
  );
}

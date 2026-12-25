import { Link } from 'react-router';
import { useMe } from '@/data/me';

/** Filled in by module 5. */
export function Home() {
  const { profile } = useMe();
  return (
    <main className="px-5 pt-(--edge-top)">
      <h1 className="pt-6 text-2xl font-semibold">Hello {profile.name}</h1>
      <Link to="/check-in" className="mt-6 inline-block py-3 underline">
        Start check-in
      </Link>
    </main>
  );
}

/** Stands in for a page until its module is built. */
export const Soon = ({ title }: { title: string }) => (
  <main className="mx-auto max-w-md px-5 pt-(--edge-top)">
    <h1 className="pt-4 text-2xl font-semibold tracking-tight">{title}</h1>
    <p className="mt-2 text-soft">This page is being built.</p>
  </main>
);

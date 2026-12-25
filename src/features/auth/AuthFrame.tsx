import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { Mark } from '@/ui/Mark';

export function AuthFrame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-(--edge-top) pb-(--edge-bottom)">
      <Mark className="mt-10 h-12 self-start" />
      <motion.div
        className="flex flex-1 flex-col"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 34 }}
      >
        <h1 className="mt-6 mb-6 text-3xl leading-tight font-semibold tracking-tight">{title}</h1>
        {children}
      </motion.div>
    </main>
  );
}

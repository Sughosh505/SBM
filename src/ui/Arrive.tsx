import { clsx } from 'clsx';
import type { ReactNode } from 'react';
import type { Way } from '@/app/way';
import { fresh, slideX } from './slide';

/**
 * Slides in from the side it comes from. Give it a `key` that changes with what it shows. What was there
 * is gone at once, so nobody waits and a screen reader never finds two.
 */
export function Arrive({ way, from = 32, className, children }: { way: Way; from?: number; className?: string; children: ReactNode }) {
  return (
    <div className={clsx('arrive', className)} {...fresh(way !== 0)} style={slideX('0', `${way * from}px`)}>
      {children}
    </div>
  );
}

import { registerPlugin } from '@capacitor/core';
import type { WatchReading } from '@/domain/watch';

export interface WatchLink {
  /** Whether Health Connect is there. Up to Android 13 it has to be installed first. */
  available: 'yes' | 'install' | 'no';
  /** What SBM may read. */
  steps: boolean;
  sleep: boolean;
  workouts: boolean;
}

interface HealthPlugin {
  status(): Promise<WatchLink>;
  /** Health Connect's own question. Answers with what is true afterwards. */
  connect(): Promise<WatchLink>;
  read(options: { days: number }): Promise<WatchReading>;
  /** Opens Health Connect, or the Play Store while it is missing. */
  open(): Promise<void>;
}

/** Ours, written in Kotlin: android/app/src/main/java/app/sbm/daily/HealthPlugin.kt. */
export const Health = registerPlugin<HealthPlugin>('Health');

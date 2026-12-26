import { Capacitor, registerPlugin } from '@capacitor/core';

/** True inside the Android app, false in a browser. */
export const native = Capacitor.isNativePlatform();

export interface PhoneInfo {
  /** What this app can do for the pages, as a number that only goes up. See update.ts. */
  level: number;
  /** Such as "samsung" or "oneplus". */
  maker: string;
  /** The text size chosen in Android's settings. 1 is normal. */
  fontScale: number;
  /** Android's battery saving leaves SBM alone. */
  batteryFree: boolean;
}

interface PhonePlugin {
  info(): Promise<PhoneInfo>;
  /** Android's own question. Answers with what is true afterwards. */
  freeBattery(): Promise<PhoneInfo>;
  openSettings(options: { page: 'notifications' | 'app' }): Promise<void>;
}

/** Ours, written in Kotlin: android/app/src/main/java/app/sbm/daily/PhonePlugin.kt. */
export const Phone = registerPlugin<PhonePlugin>('Phone');

import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

const native = Capacitor.isNativePlatform();
const quietly = (run: () => Promise<void>) => {
  if (native) run().catch(() => {});
};

/** Small clicks while a ruler moves. Android only clicks between start and end. */
export const rulerStart = () => quietly(() => Haptics.selectionStart());
export const rulerTick = () => quietly(() => Haptics.selectionChanged());
export const rulerEnd = () => quietly(() => Haptics.selectionEnd());

export const tap = () => quietly(() => Haptics.impact({ style: ImpactStyle.Light }));
export const thud = () => quietly(() => Haptics.impact({ style: ImpactStyle.Medium }));
export const success = () => quietly(() => Haptics.notification({ type: NotificationType.Success }));

import { App } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import { native, Phone } from './phone';

const KEY = 'sbm.text';
/** The largest text that every screen was tried with. */
const LARGEST = 1.3;

const scale = (by: number) => {
  document.documentElement.style.fontSize = by === 1 ? '' : `${16 * by}px`;
};

/** Text as large as the phone's settings say. Remembered, so the first picture already has it. */
export function sizeText() {
  if (!native) return;
  scale(Number(localStorage.getItem(KEY)) || 1);
  void Phone.info()
    .then(({ fontScale }) => {
      const by = Math.min(LARGEST, Math.max(1, fontScale));
      localStorage.setItem(KEY, String(by));
      scale(by);
    })
    .catch(() => {});
}

/** Takes the start screen away once there is something behind it. */
export function showApp() {
  if (native) setTimeout(() => void SplashScreen.hide().catch(() => {}), 50);
}

export const leaveApp = () => void App.minimizeApp();

/** Android's back gesture and button. */
export function onBack(back: () => void) {
  if (native) void App.addListener('backButton', back);
}

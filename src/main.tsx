import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { goBack } from './app/back';
import { router } from './app/routes';
import { configured } from './data/server';
import { startSession } from './data/session';
import { onReminderTap } from './native/alarms';
import { native } from './native/phone';
import { leaveApp, onBack, showApp, sizeText } from './native/start';
import { lookForUpdate, pagesWork } from './native/update';
import './styles/app.css';

pagesWork();
sizeText();
if (configured) startSession();
const queries = new QueryClient({ defaultOptions: { queries: { retry: 2 } } });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queries}>
      <MotionConfig reducedMotion="user">
        <RouterProvider router={router} />
      </MotionConfig>
    </QueryClientProvider>
  </StrictMode>,
);
showApp();

// A tapped reminder opens its screen. Back closes what is open, then goes to Home, then leaves the app.
onReminderTap((route) => void router.navigate(route));
onBack(() => {
  if (goBack()) return;
  const { pathname } = router.state.location;
  if (['/', '/sign-in', '/welcome'].includes(pathname)) leaveApp();
  else void router.navigate(pathname === '/join' ? '/sign-in' : '/');
});
if (native) {
  const look = () => {
    if (document.visibilityState === 'visible') lookForUpdate().catch(() => {});
  };
  look();
  document.addEventListener('visibilitychange', look);
}

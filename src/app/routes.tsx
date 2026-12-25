import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { Join } from '@/features/auth/Join';
import { SignIn } from '@/features/auth/SignIn';
import { CheckInPage } from '@/features/checkin/CheckInPage';
import { FoodGuide } from '@/features/food/FoodGuide';
import { Home } from '@/features/home/Home';
import { WeighIn } from '@/features/weight/WeighIn';
import { Welcome } from '@/features/welcome/Welcome';
import { Ready, SignedIn } from './Gate';
import { Shell } from './Shell';
import { Soon } from './Soon';

const routes: RouteObject[] = [
  { path: '/sign-in', element: <SignIn /> },
  { path: '/join', element: <Join /> },
  {
    element: <SignedIn />,
    children: [
      { path: '/welcome', element: <Welcome /> },
      { element: <Ready />, children: [
          {
            element: <Shell />,
            children: [
              { path: '/', element: <Home /> },
              { path: '/food', element: <FoodGuide /> },
              { path: '/stats', element: <Soon title="Stats" /> },
              { path: '/profile', element: <Soon title="Profile" /> },
            ],
          },
          { path: '/check-in', element: <CheckInPage /> },
          { path: '/weigh-in', element: <WeighIn /> },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
];

export const router = createBrowserRouter(routes);

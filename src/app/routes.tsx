import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { configured } from '@/data/server';
import { Join } from '@/features/auth/Join';
import { SignIn } from '@/features/auth/SignIn';
import { TryOut } from '@/features/auth/TryOut';
import { CheckInPage } from '@/features/checkin/CheckInPage';
import { FoodGuide } from '@/features/food/FoodGuide';
import { Home } from '@/features/home/Home';
import { Meals } from '@/features/meals/Meals';
import { Goals } from '@/features/profile/Goals';
import { Help } from '@/features/profile/Help';
import { Profile } from '@/features/profile/Profile';
import { Reminders } from '@/features/profile/Reminders';
import { Watch } from '@/features/profile/Watch';
import { Stats } from '@/features/stats/Stats';
import { WeighIn } from '@/features/weight/WeighIn';
import { Welcome } from '@/features/welcome/Welcome';
import { Ready, SignedIn } from './Gate';
import { Shell } from './Shell';

const routes: RouteObject[] = [
  { path: '/sign-in', element: configured ? <SignIn /> : <TryOut /> },
  { path: '/join', element: configured ? <Join /> : <Navigate to="/sign-in" replace /> },
  {
    element: <SignedIn />,
    children: [
      { path: '/welcome', element: <Welcome /> },
      { element: <Ready />, children: [
          {
            element: <Shell />,
            children: [
              { path: '/', element: <Home /> },
              { path: '/meals', element: <Meals /> },
              { path: '/food', element: <FoodGuide /> },
              { path: '/stats', element: <Stats /> },
              { path: '/profile', element: <Profile /> },
            ],
          },
          { path: '/check-in', element: <CheckInPage /> },
          { path: '/weigh-in', element: <WeighIn /> },
          { path: '/profile/goals', element: <Goals /> },
          { path: '/profile/reminders', element: <Reminders /> },
          { path: '/profile/watch', element: <Watch /> },
          { path: '/profile/help', element: <Help /> },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
];

export const router = createBrowserRouter(routes);

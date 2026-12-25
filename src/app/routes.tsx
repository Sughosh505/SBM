import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { Join } from '@/features/auth/Join';
import { SignIn } from '@/features/auth/SignIn';
import { Home } from '@/features/home/Home';
import { Welcome } from '@/features/welcome/Welcome';
import { Ready, SignedIn } from './Gate';

const routes: RouteObject[] = [
  { path: '/sign-in', element: <SignIn /> },
  { path: '/join', element: <Join /> },
  {
    element: <SignedIn />,
    children: [
      { path: '/welcome', element: <Welcome /> },
      { element: <Ready />, children: [{ path: '/', element: <Home /> }] },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
];

export const router = createBrowserRouter(routes);

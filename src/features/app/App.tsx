import { useEffect, useState } from 'react';
import { createHashRouter, RouterProvider } from 'react-router';
import { repo } from '../../data';
import { ensureSeeded } from '../../data/seed/seed';
import { TodayHome } from '../today/TodayHome';
import { StepPlayer } from '../player/StepPlayer';
import { AboutPage } from '../about/AboutPage';
import { studioRoutes } from '../studio/routes';
import { Announcer, Toasts } from '../../ui/Toasts';

// Hash routing: deep links survive refreshes on static hosting and offline.
const router = createHashRouter([
  { path: '/', element: <TodayHome /> },
  { path: '/play/:activityId', element: <StepPlayer /> },
  { path: '/about', element: <AboutPage /> },
  studioRoutes,
]);

export function App() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    ensureSeeded(repo).then(() => setReady(true));
  }, []);
  return (
    <>
      {ready ? <RouterProvider router={router} /> : <div className="boot" aria-busy="true" aria-label="Loading StepWise" />}
      <Toasts />
      <Announcer />
    </>
  );
}

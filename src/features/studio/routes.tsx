import { Navigate, Outlet, type RouteObject } from 'react-router';
import { lazy, Suspense, useEffect, useState } from 'react';
import { repo } from '../../data';
import { PinGate } from './PinGate';

// Studio code (charts, drag-and-drop) loads only when a support worker opens it, keeping Today light.
const StudioLayout = lazy(() => import('./StudioLayout').then((m) => ({ default: m.StudioLayout })));
const ClientOverview = lazy(() => import('./ClientOverview').then((m) => ({ default: m.ClientOverview })));
const ActivityEditor = lazy(() => import('./ActivityEditor').then((m) => ({ default: m.ActivityEditor })));
const SchedulePage = lazy(() => import('./SchedulePage').then((m) => ({ default: m.SchedulePage })));
const InsightsPage = lazy(() => import('./InsightsPage').then((m) => ({ default: m.InsightsPage })));
const SettingsPage = lazy(() => import('./SettingsPage').then((m) => ({ default: m.SettingsPage })));

function StudioHome() {
  const [to, setTo] = useState<string | null>(null);
  useEffect(() => {
    (async () => {
      const active = await repo.getMeta<string>('activeClientId');
      const id = active ?? (await repo.listClients())[0]?.id;
      setTo(id ? `/studio/c/${id}` : null);
    })();
  }, []);
  return to ? <Navigate to={to} replace /> : null;
}

export const studioRoutes: RouteObject = {
  path: '/studio',
  element: (
    <PinGate>
      <Suspense fallback={<div className="boot" aria-busy="true" />}>
        <Outlet />
      </Suspense>
    </PinGate>
  ),
  children: [
    { index: true, element: <StudioHome /> },
    {
      path: 'c/:clientId',
      element: <StudioLayout />,
      children: [
        { index: true, element: <ClientOverview /> },
        { path: 'a/:activityId', element: <ActivityEditor /> },
        { path: 'schedule', element: <SchedulePage /> },
        { path: 'insights', element: <InsightsPage /> },
        { path: 'settings', element: <SettingsPage /> },
      ],
    },
  ],
};

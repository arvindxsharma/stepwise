import { registerSW } from 'virtual:pwa-register';

/** Registers the service worker that precaches the whole app, so it opens offline. */
export function registerServiceWorker() {
  if (import.meta.env.DEV || !('serviceWorker' in navigator)) return;
  registerSW({ immediate: true });
}

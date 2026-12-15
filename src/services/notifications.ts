/** Thin wrapper over the Notification API so the UI can explain before the browser asks. */
export type NotifyPermission = 'unsupported' | NotificationPermission;

export const notificationPermission = (): NotifyPermission =>
  typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported';

export async function requestNotifications(): Promise<NotifyPermission> {
  if (notificationPermission() === 'unsupported') return 'unsupported';
  return Notification.requestPermission();
}

export async function showNotification(title: string, body: string, tag: string) {
  if (notificationPermission() !== 'granted') return;
  const options: NotificationOptions = { body, tag, icon: `${import.meta.env.BASE_URL}icon-192.png` };
  const reg = await navigator.serviceWorker?.getRegistration();
  if (reg) await reg.showNotification(title, options);
  else new Notification(title, options);
}

/** Local-date helpers. Schedules are wall-clock times in the client's own day, never UTC. */
export const pad = (n: number) => String(n).padStart(2, '0');

export const toDateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function fromDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function atTime(day: Date, hhmm: string): Date {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date(day);
  d.setHours(h, m, 0, 0);
  return d;
}

export function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

/** Monday-first week containing `d`. */
export function weekOf(d: Date): Date[] {
  const start = addDays(d, -((d.getDay() + 6) % 7));
  start.setHours(0, 0, 0, 0);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export const formatTime = (hhmm: string) =>
  atTime(new Date(2000, 0, 1), hhmm).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

export const formatLongDate = (d: Date) =>
  d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

export function partOfDay(d: Date): 'morning' | 'afternoon' | 'evening' {
  const h = d.getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  const m = Math.floor(s / 60);
  const rest = s % 60;
  if (m === 0) return `${rest} sec`;
  return rest === 0 ? `${m} min` : `${m} min ${rest} sec`;
}

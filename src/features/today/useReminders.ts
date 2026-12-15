import { useCallback, useEffect, useState } from 'react';
import { repo } from '../../data';
import type { Client } from '../../data/types';
import { dueReminders, type DueReminder } from '../../services/schedule';
import { showNotification } from '../../services/notifications';
import { formatTime } from '../../services/dates';
import { todayStatus } from './useToday';

export const SNOOZE_MINUTES = 10;

type ReminderState = Record<string, { dismissed?: boolean; snoozeUntil?: string; notified?: boolean }>;

export interface ActiveReminder extends DueReminder {
  title: string;
}

/** Checks every 30 seconds for reminders that are due, snoozed or already handled. */
export function useReminders(client: Client | null | undefined) {
  const [active, setActive] = useState<ActiveReminder[]>([]);

  const check = useCallback(async () => {
    if (!client) return setActive([]);
    const now = new Date();
    const activities = await repo.listActivities(client.id);
    const ids = new Set(activities.map((a) => a.id));
    const schedules = (await repo.listSchedules()).filter((s) => ids.has(s.activityId));
    const sessions = await repo.listSessions(client.id);
    const state = (await repo.getMeta<ReminderState>('reminderState')) ?? {};
    const out: ActiveReminder[] = [];
    let changed = false;
    for (const due of dueReminders(schedules, now)) {
      const s = state[due.occurrenceKey] ?? {};
      if (s.dismissed) continue;
      if (s.snoozeUntil && new Date(s.snoozeUntil) > now) continue;
      if (todayStatus(sessions, due.activityId, now).status === 'done') continue;
      const title = activities.find((a) => a.id === due.activityId)?.title ?? 'Activity';
      out.push({ ...due, title });
      if (!s.notified) {
        state[due.occurrenceKey] = { ...s, notified: true };
        changed = true;
        void showNotification(`Time for: ${title}`, `It starts at ${formatTime(due.at.toTimeString().slice(0, 5))}. Open StepWise when you are ready.`, due.occurrenceKey);
      }
    }
    if (changed) await repo.setMeta('reminderState', state);
    setActive(out);
  }, [client]);

  useEffect(() => {
    void check();
    const t = setInterval(check, 30_000);
    const onVisible = () => document.visibilityState === 'visible' && void check();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [check]);

  const update = async (key: string, patch: ReminderState[string]) => {
    const state = (await repo.getMeta<ReminderState>('reminderState')) ?? {};
    state[key] = { ...state[key], ...patch };
    await repo.setMeta('reminderState', state);
    await check();
  };

  return {
    reminders: active,
    snooze: (key: string) => update(key, { snoozeUntil: new Date(Date.now() + SNOOZE_MINUTES * 60_000).toISOString() }),
    dismiss: (key: string) => update(key, { dismissed: true }),
  };
}

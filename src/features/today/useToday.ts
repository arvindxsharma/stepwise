import { repo } from '../../data';
import { useRepoQuery } from '../../data/hooks';
import type { Activity, Client, Schedule, Session } from '../../data/types';
import { atTime, toDateKey } from '../../services/dates';
import { effectiveStatus } from '../../services/insights';
import { occursOn } from '../../services/schedule';
import type { DayStatus } from '../../ui/StatusBadge';

export interface TodayItem {
  activity: Activity;
  schedule: Schedule | null;
  at: Date | null;
  status: DayStatus;
  /** Zero-based step the person stopped on, when in progress. */
  position: number;
  stepCount: number;
}

export function todayStatus(sessions: Session[], activityId: string, now: Date): { status: DayStatus; position: number } {
  const today = toDateKey(now);
  const mine = sessions.filter((s) => s.activityId === activityId && toDateKey(new Date(s.startedAt)) === today);
  if (mine.some((s) => s.status === 'completed')) return { status: 'done', position: 0 };
  const open = mine.find((s) => effectiveStatus(s, now) === 'in_progress');
  if (open) return { status: 'progress', position: open.currentPosition };
  return { status: 'new', position: 0 };
}

export function useToday(client: Client | null | undefined, now: Date) {
  const dayKey = toDateKey(now);
  return useRepoQuery(async () => {
    if (!client) return { scheduled: [] as TodayItem[], other: [] as TodayItem[] };
    const [activities, schedules, sessions] = await Promise.all([
      repo.listActivities(client.id),
      repo.listSchedules(),
      repo.listSessions(client.id),
    ]);
    const items: TodayItem[] = await Promise.all(
      activities.map(async (activity) => {
        const schedule = schedules.find((s) => s.activityId === activity.id && occursOn(s, now)) ?? null;
        const { status, position } = todayStatus(sessions, activity.id, now);
        const stepCount = (await repo.listSteps(activity.id)).length;
        return { activity, schedule, at: schedule ? atTime(now, schedule.time) : null, status, position, stepCount };
      }),
    );
    return {
      scheduled: items.filter((i) => i.at).sort((a, b) => a.at!.getTime() - b.at!.getTime()),
      other: items.filter((i) => !i.at && i.stepCount > 0),
    };
    // Re-query when the day changes.
  }, [client?.id, dayKey]);
}

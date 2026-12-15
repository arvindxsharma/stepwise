import type { RepeatRule, Schedule, Weekday } from '../data/types';
import { addDays, atTime, fromDateKey, toDateKey } from './dates';

export const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

/** Does this schedule happen on the given local day? */
export function occursOn(schedule: Schedule, day: Date): boolean {
  if (!schedule.active) return false;
  const key = toDateKey(day);
  if (key < schedule.startDate) return false;
  const rule = schedule.repeatRule;
  switch (rule.kind) {
    case 'once':
      return key === schedule.startDate;
    case 'daily':
      return true;
    case 'weekdays':
      return day.getDay() >= 1 && day.getDay() <= 5;
    case 'custom':
      return rule.days.includes(day.getDay() as Weekday);
  }
}

/** The next time this schedule fires at or after `from`, within the next 8 days. */
export function nextOccurrence(schedule: Schedule, from: Date): Date | null {
  for (let i = 0; i < 8; i++) {
    const day = addDays(from, i);
    if (!occursOn(schedule, day)) continue;
    const at = atTime(day, schedule.time);
    if (at >= from || i > 0) return at;
  }
  return null;
}

export function describeRepeat(rule: RepeatRule, startDate?: string): string {
  switch (rule.kind) {
    case 'once':
      return startDate
        ? `Once, on ${fromDateKey(startDate).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}`
        : 'Once';
    case 'daily':
      return 'Every day';
    case 'weekdays':
      return 'Monday to Friday';
    case 'custom': {
      if (rule.days.length === 0) return 'No days chosen';
      const order: Weekday[] = [1, 2, 3, 4, 5, 6, 0];
      return 'Every ' + order.filter((d) => rule.days.includes(d)).map((d) => WEEKDAY_NAMES[d]).join(', ');
    }
  }
}

export interface DueReminder {
  scheduleId: string;
  activityId: string;
  at: Date;
  /** Key used to remember that this exact occurrence was shown or snoozed. */
  occurrenceKey: string;
}

/**
 * Reminders whose window is open now: from `reminderMinutesBefore` before the start
 * until 60 minutes after it. Occurrences already dismissed are filtered by the caller.
 */
export function dueReminders(schedules: Schedule[], now: Date): DueReminder[] {
  const out: DueReminder[] = [];
  for (const s of schedules) {
    if (!occursOn(s, now)) continue;
    const at = atTime(now, s.time);
    const opens = at.getTime() - s.reminderMinutesBefore * 60_000;
    const closes = at.getTime() + 60 * 60_000;
    if (now.getTime() >= opens && now.getTime() <= closes) {
      out.push({ scheduleId: s.id, activityId: s.activityId, at, occurrenceKey: `${s.id}@${toDateKey(now)}` });
    }
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime());
}

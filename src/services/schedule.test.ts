import { describe, expect, it } from 'vitest';
import type { Schedule } from '../data/types';
import { describeRepeat, dueReminders, nextOccurrence, occursOn } from './schedule';

const base: Schedule = { id: 's1', activityId: 'a1', startDate: '2026-12-01', time: '09:15', repeatRule: { kind: 'daily' }, reminderMinutesBefore: 10, active: true };
const day = (y: number, m: number, d: number, h = 0, min = 0) => new Date(y, m - 1, d, h, min);

describe('occursOn', () => {
  it('never runs before the start date or when paused', () => {
    expect(occursOn(base, day(2026, 11, 30))).toBe(false);
    expect(occursOn({ ...base, active: false }, day(2026, 12, 2))).toBe(false);
  });
  it('handles once, weekdays and custom days', () => {
    expect(occursOn({ ...base, repeatRule: { kind: 'once' } }, day(2026, 12, 1))).toBe(true);
    expect(occursOn({ ...base, repeatRule: { kind: 'once' } }, day(2026, 12, 2))).toBe(false);
    expect(occursOn({ ...base, repeatRule: { kind: 'weekdays' } }, day(2026, 12, 5))).toBe(false); // Saturday
    expect(occursOn({ ...base, repeatRule: { kind: 'weekdays' } }, day(2026, 12, 7))).toBe(true); // Monday
    expect(occursOn({ ...base, repeatRule: { kind: 'custom', days: [2, 4] } }, day(2026, 12, 15))).toBe(true); // Tuesday
    expect(occursOn({ ...base, repeatRule: { kind: 'custom', days: [2, 4] } }, day(2026, 12, 16))).toBe(false);
  });
});

describe('nextOccurrence', () => {
  it('returns today if the time is still ahead, otherwise the next matching day', () => {
    expect(nextOccurrence(base, day(2026, 12, 15, 8))).toEqual(day(2026, 12, 15, 9, 15));
    expect(nextOccurrence(base, day(2026, 12, 15, 10))).toEqual(day(2026, 12, 16, 9, 15));
    const fri = { ...base, repeatRule: { kind: 'weekdays' as const } };
    expect(nextOccurrence(fri, day(2026, 12, 18, 10))).toEqual(day(2026, 12, 21, 9, 15)); // Friday -> Monday
  });
});

describe('dueReminders', () => {
  it('opens the lead time before the start and closes an hour after', () => {
    expect(dueReminders([base], day(2026, 12, 15, 9, 4))).toHaveLength(0);
    const due = dueReminders([base], day(2026, 12, 15, 9, 5));
    expect(due).toHaveLength(1);
    expect(due[0].occurrenceKey).toBe('s1@2026-12-15');
    expect(dueReminders([base], day(2026, 12, 15, 10, 16))).toHaveLength(0);
  });
});

describe('describeRepeat', () => {
  it('reads like plain English, Monday first', () => {
    expect(describeRepeat({ kind: 'weekdays' })).toBe('Monday to Friday');
    expect(describeRepeat({ kind: 'custom', days: [0, 2] })).toBe('Every Tuesday, Sunday');
  });
});

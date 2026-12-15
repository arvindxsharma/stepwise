import { describe, expect, it } from 'vitest';
import type { Activity, Session, Step, StepEvent } from '../data/types';
import { activityInsights, effectiveStatus, summarize } from './insights';

const now = new Date('2026-12-15T12:00:00Z');
const activity: Activity = { id: 'a', clientId: 'c', title: 'Make toast', coverImageId: null, category: 'Kitchen', estMinutes: 5, createdAt: '', updatedAt: '' };
const steps: Step[] = ['Bread', 'Toaster', 'Lever'].map((title, position) => ({
  id: `s${position}`, activityId: 'a', position, title, instruction: '', imageId: null, altText: title, audioId: null, timerSeconds: null, safetyNote: null,
}));
const t = (min: number, sec = 0) => new Date(Date.UTC(2026, 11, 14, 8, min, sec)).toISOString();
const session = (id: string, status: Session['status'], currentPosition: number, finishedAt: string | null): Session => ({ id, activityId: 'a', clientId: 'c', startedAt: t(0), finishedAt, status, currentPosition });
const ev = (sessionId: string, stepId: string, eventType: StepEvent['eventType'], timestamp: string): StepEvent => ({ id: `${sessionId}${stepId}${eventType}${timestamp}`, sessionId, stepId, eventType, timestamp });

describe('activityInsights', () => {
  const sessions = [session('x', 'completed', 2, t(3)), session('y', 'abandoned', 2, t(2))];
  const events = [
    ev('x', 's0', 'viewed', t(0)), ev('x', 's0', 'completed', t(0, 20)),
    ev('x', 's1', 'viewed', t(0, 20)), ev('x', 's1', 'completed', t(0, 50)),
    ev('x', 's2', 'viewed', t(0, 50)), ev('x', 's2', 'repeated', t(1)), ev('x', 's2', 'repeated', t(1, 10)), ev('x', 's2', 'completed', t(2)),
    ev('y', 's2', 'viewed', t(1)), ev('y', 's2', 'help', t(1, 30)),
  ];
  const [r] = activityInsights([activity], new Map([['a', steps]]), sessions, events, now);

  it('computes completion rate, time per step and the hardest step', () => {
    expect(r.completionRate).toBe(0.5);
    expect(r.steps[0].avgSeconds).toBe(20);
    expect(r.steps[1].avgSeconds).toBe(30);
    expect(r.mostRepeated?.title).toBe('Lever');
    expect(r.mostQuit?.title).toBe('Lever');
    expect(r.helpPresses).toBe(1);
  });

  it('writes a text summary for every chart', () => {
    expect(summarize(r)).toContain('Step 3, "Lever", was repeated most (2 times).');
  });

  it('treats a session left open for over 12 hours as stopped', () => {
    expect(effectiveStatus(session('z', 'in_progress', 1, null), now)).toBe('abandoned');
  });
});

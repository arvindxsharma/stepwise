import type { Activity, ID, Session, Step, StepEvent } from '../data/types';

/** A session left open for more than 12 hours counts as stopped where it was. */
export const STALE_MS = 12 * 60 * 60 * 1000;

export interface StepStat {
  stepId: ID;
  position: number;
  title: string;
  avgSeconds: number | null;
  repeats: number;
  backs: number;
  helps: number;
  quits: number;
}

export interface ActivityInsight {
  activity: Activity;
  sessions: number;
  completed: number;
  /** 0..1, or null when the activity was never started. */
  completionRate: number | null;
  avgMinutes: number | null;
  helpPresses: number;
  steps: StepStat[];
  mostRepeated: StepStat | null;
  mostQuit: StepStat | null;
}

export function effectiveStatus(s: Session, now: Date): Session['status'] {
  if (s.status === 'in_progress' && now.getTime() - new Date(s.startedAt).getTime() > STALE_MS) return 'abandoned';
  return s.status;
}

export function activityInsights(
  activities: Activity[],
  stepsByActivity: Map<ID, Step[]>,
  sessions: Session[],
  events: StepEvent[],
  now = new Date(),
): ActivityInsight[] {
  const eventsBySession = new Map<ID, StepEvent[]>();
  for (const e of events) {
    const list = eventsBySession.get(e.sessionId) ?? [];
    list.push(e);
    eventsBySession.set(e.sessionId, list);
  }

  return activities.map((activity) => {
    const steps = stepsByActivity.get(activity.id) ?? [];
    const mine = sessions.filter((s) => s.activityId === activity.id);
    const finished = mine.filter((s) => effectiveStatus(s, now) !== 'in_progress');
    const completed = finished.filter((s) => s.status === 'completed');

    const stats = new Map<ID, StepStat & { durations: number[] }>(
      steps.map((s) => [s.id, { stepId: s.id, position: s.position, title: s.title, avgSeconds: null, repeats: 0, backs: 0, helps: 0, quits: 0, durations: [] }]),
    );

    let helpPresses = 0;
    for (const session of mine) {
      const list = (eventsBySession.get(session.id) ?? []).slice().sort((a, b) => a.timestamp.localeCompare(b.timestamp));
      const lastViewed = new Map<ID, number>();
      for (const e of list) {
        const stat = stats.get(e.stepId);
        const t = new Date(e.timestamp).getTime();
        if (e.eventType === 'help') helpPresses++;
        if (!stat) continue;
        if (e.eventType === 'viewed') lastViewed.set(e.stepId, t);
        if (e.eventType === 'repeated') stat.repeats++;
        if (e.eventType === 'back') stat.backs++;
        if (e.eventType === 'help') stat.helps++;
        if (e.eventType === 'completed' && lastViewed.has(e.stepId)) {
          stat.durations.push((t - lastViewed.get(e.stepId)!) / 1000);
        }
      }
      if (effectiveStatus(session, now) === 'abandoned') {
        const quitStep = steps[Math.min(session.currentPosition, steps.length - 1)];
        if (quitStep) stats.get(quitStep.id)!.quits++;
      }
    }

    const stepStats: StepStat[] = [...stats.values()]
      .sort((a, b) => a.position - b.position)
      .map(({ durations, ...rest }) => ({
        ...rest,
        avgSeconds: durations.length ? durations.reduce((x, y) => x + y, 0) / durations.length : null,
      }));

    const pick = (key: 'repeats' | 'quits') =>
      stepStats.reduce<StepStat | null>((best, s) => (s[key] > 0 && (!best || s[key] > best[key]) ? s : best), null);

    const durations = completed
      .filter((s) => s.finishedAt)
      .map((s) => (new Date(s.finishedAt!).getTime() - new Date(s.startedAt).getTime()) / 60000);

    return {
      activity,
      sessions: mine.length,
      completed: completed.length,
      completionRate: finished.length ? completed.length / finished.length : null,
      avgMinutes: durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : null,
      helpPresses,
      steps: stepStats,
      mostRepeated: pick('repeats'),
      mostQuit: pick('quits'),
    };
  });
}

/** One-sentence summary used beside every chart, so the data never lives only in a picture. */
export function summarize(i: ActivityInsight): string {
  if (i.sessions === 0) return `${i.activity.title} has not been tried yet.`;
  const pct = i.completionRate === null ? 'still in progress' : `finished ${Math.round(i.completionRate * 100)}% of the time`;
  const parts = [`${i.activity.title} was started ${i.sessions} ${i.sessions === 1 ? 'time' : 'times'} and ${pct}.`];
  if (i.mostRepeated) parts.push(`Step ${i.mostRepeated.position + 1}, "${i.mostRepeated.title}", was repeated most (${i.mostRepeated.repeats} times).`);
  if (i.mostQuit) parts.push(`People most often stopped at step ${i.mostQuit.position + 1}, "${i.mostQuit.title}".`);
  if (i.helpPresses) parts.push(`Help was asked for ${i.helpPresses} ${i.helpPresses === 1 ? 'time' : 'times'}.`);
  return parts.join(' ');
}

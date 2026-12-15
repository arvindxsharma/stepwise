import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router';
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { CircleCheck, CircleDot, CircleX, HandHelping, ListChecks, Repeat, Activity as Pulse } from 'lucide-react';
import { repo } from '../../data';
import { useRepoQuery } from '../../data/hooks';
import type { ID, Step } from '../../data/types';
import { activityInsights, effectiveStatus, summarize } from '../../services/insights';
import { formatDuration } from '../../services/dates';
import { EmptyState } from '../../ui/Controls';

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

export function InsightsPage() {
  const { clientId = '' } = useParams();
  const [pick, setPick] = useState<ID | null>(null);
  const data = useRepoQuery(async () => {
    const activities = await repo.listActivities(clientId);
    const stepsByActivity = new Map<ID, Step[]>();
    for (const a of activities) stepsByActivity.set(a.id, await repo.listSteps(a.id));
    const sessions = await repo.listSessions(clientId);
    const events = await repo.listEvents(sessions.map((s) => s.id));
    return { activities, stepsByActivity, sessions, events };
  }, [clientId]);

  useEffect(() => {
    document.title = 'Insights, StepWise Studio';
  }, []);

  const insights = useMemo(
    () => (data ? activityInsights(data.activities, data.stepsByActivity, data.sessions, data.events) : []),
    [data],
  );

  if (!data) return <div className="studio-pad" aria-busy="true" />;
  if (data.sessions.length === 0) {
    return (
      <div className="studio-pad">
        <h1>Insights</h1>
        <EmptyState icon={<Pulse />} title="No activity history yet">When the client uses an activity in Today, what happened shows up here.</EmptyState>
      </div>
    );
  }

  const now = new Date();
  const finished = data.sessions.filter((s) => effectiveStatus(s, now) !== 'in_progress');
  const completed = finished.filter((s) => s.status === 'completed').length;
  const helps = insights.reduce((n, i) => n + i.helpPresses, 0);
  const rate = finished.length ? Math.round((completed / finished.length) * 100) : 0;
  const selected = insights.find((i) => i.activity.id === pick) ?? insights.find((i) => i.sessions > 0) ?? insights[0];
  const rateData = insights.map((i) => ({ name: i.activity.title, rate: i.completionRate === null ? 0 : Math.round(i.completionRate * 100) }));
  const stepData = selected?.steps.map((s) => ({
    name: `${s.position + 1}`,
    title: s.title,
    seconds: s.avgSeconds ? Math.round(s.avgSeconds) : 0,
    flagged: s.stepId === selected.mostRepeated?.stepId || s.stepId === selected.mostQuit?.stepId,
  })) ?? [];

  return (
    <div className="studio-pad insights">
      <div className="page-head">
        <div>
          <h1>Insights</h1>
          <p className="section-sub">From the last {Math.max(1, Math.round((now.getTime() - new Date(data.sessions[data.sessions.length - 1].startedAt).getTime()) / 86_400_000))} days on this device.</p>
        </div>
      </div>

      <dl className="kpis">
        <div className="kpi card">
          <dt><ListChecks aria-hidden="true" />Finished</dt>
          <dd>{rate}%</dd>
          <dd className="kpi-note">{completed} of {finished.length} activities started</dd>
        </div>
        <div className="kpi card">
          <dt><Pulse aria-hidden="true" />Times started</dt>
          <dd>{data.sessions.length}</dd>
          <dd className="kpi-note">across {data.activities.length} activities</dd>
        </div>
        <div className="kpi card">
          <dt><HandHelping aria-hidden="true" />Asked for help</dt>
          <dd>{helps}</dd>
          <dd className="kpi-note">{helps ? 'See which steps below' : 'No help needed'}</dd>
        </div>
      </dl>

      <section className="chart-card card" aria-labelledby="rate-h">
        <h2 id="rate-h">How often each activity is finished</h2>
        <figure className="chart">
          <div className="chart-box" style={{ height: 56 + rateData.length * 56 }} aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart accessibilityLayer={false} data={rateData} layout="vertical" margin={{ top: 4, right: 56, bottom: 4, left: 8 }} barCategoryGap={14}>
                <CartesianGrid horizontal={false} stroke="var(--line)" />
                <XAxis type="number" domain={[0, 100]} tickFormatter={(v) => `${v}%`} stroke="var(--ink-soft)" tick={{ fill: 'var(--ink-soft)', fontSize: 13 }} />
                <YAxis type="category" dataKey="name" width={170} stroke="var(--ink-soft)" tick={{ fill: 'var(--ink)', fontSize: 14 }} />
                <Bar dataKey="rate" fill="var(--accent)" radius={[0, 8, 8, 0]} isAnimationActive={false}>
                  <LabelList dataKey="rate" position="right" formatter={(v: unknown) => `${v}%`} fill="var(--ink)" fontSize={14} fontWeight={700} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <figcaption>
            <ul className="chart-summary">
              {insights.map((i) => (
                <li key={i.activity.id}>{summarize(i)}</li>
              ))}
            </ul>
          </figcaption>
        </figure>
      </section>

      {selected ? (
        <section className="chart-card card" aria-labelledby="steps-h">
          <div className="chart-head">
            <h2 id="steps-h">Step by step</h2>
            <div className="field inline">
              <label htmlFor="pick-act">Activity</label>
              <select id="pick-act" className="select" value={selected.activity.id} onChange={(e) => setPick(e.target.value)}>
                {insights.map((i) => (
                  <option key={i.activity.id} value={i.activity.id}>{i.activity.title}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="callouts">
            <p className="callout callout-info">
              <Repeat aria-hidden="true" />
              <span>
                {selected.mostRepeated
                  ? <>Repeated most: <strong>step {selected.mostRepeated.position + 1}, {selected.mostRepeated.title}</strong> ({selected.mostRepeated.repeats} times). Try a clearer photo or a shorter sentence.</>
                  : 'No step was repeated.'}
              </span>
            </p>
            <p className="callout callout-caution">
              <CircleX aria-hidden="true" />
              <span>
                {selected.mostQuit
                  ? <>Stopped most often at: <strong>step {selected.mostQuit.position + 1}, {selected.mostQuit.title}</strong> ({selected.mostQuit.quits} times). Consider splitting it in two.</>
                  : 'Nobody stopped part way.'}
              </span>
            </p>
          </div>
          <figure className="chart">
            <figcaption className="chart-caption">Average time on each step, in seconds. Bars with a dashed outline are the steps called out above.</figcaption>
            <div className="chart-box" style={{ height: 240 }} aria-hidden="true">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart accessibilityLayer={false} data={stepData} margin={{ top: 28, right: 8, bottom: 4, left: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--line)" />
                  <XAxis dataKey="name" tickFormatter={(v) => `Step ${v}`} stroke="var(--ink-soft)" tick={{ fill: 'var(--ink)', fontSize: 13 }} />
                  <YAxis stroke="var(--ink-soft)" tick={{ fill: 'var(--ink-soft)', fontSize: 13 }} width={40} />
                  <Bar dataKey="seconds" radius={[8, 8, 0, 0]} isAnimationActive={false}>
                    {stepData.map((d) => (
                      <Cell key={d.name} fill={d.flagged ? 'var(--progress)' : 'var(--accent)'} stroke={d.flagged ? 'var(--ink)' : 'none'} strokeWidth={d.flagged ? 2.5 : 0} strokeDasharray={d.flagged ? '6 4' : undefined} />
                    ))}
                    <LabelList dataKey="seconds" position="top" formatter={(v: unknown) => `${v}s`} fill="var(--ink)" fontSize={13} fontWeight={700} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <table className="data-table">
              <caption className="visually-hidden">Step details for {selected.activity.title}</caption>
              <thead>
                <tr>
                  <th scope="col">Step</th>
                  <th scope="col">Average time</th>
                  <th scope="col">Repeated</th>
                  <th scope="col">Went back</th>
                  <th scope="col">Help</th>
                  <th scope="col">Stopped here</th>
                </tr>
              </thead>
              <tbody>
                {selected.steps.map((s) => (
                  <tr key={s.stepId}>
                    <th scope="row">{s.position + 1}. {s.title}</th>
                    <td>{s.avgSeconds === null ? 'No data' : formatDuration(s.avgSeconds)}</td>
                    <td>{s.repeats}</td>
                    <td>{s.backs}</td>
                    <td>{s.helps}</td>
                    <td>{s.quits}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </figure>
        </section>
      ) : null}

      <section className="card chart-card" aria-labelledby="hist-h">
        <h2 id="hist-h">History</h2>
        {/* A scrollable region must be keyboard-focusable (WCAG 2.1.1). */}
        {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
        <div className="table-scroll" tabIndex={0} role="region" aria-labelledby="hist-h">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">When</th>
                <th scope="col">Activity</th>
                <th scope="col">Result</th>
                <th scope="col">Time taken</th>
              </tr>
            </thead>
            <tbody>
              {data.sessions.slice(0, 25).map((s) => {
                const status = effectiveStatus(s, now);
                const a = data.activities.find((x) => x.id === s.activityId);
                const steps = data.stepsByActivity.get(s.activityId) ?? [];
                const at = steps[Math.min(s.currentPosition, steps.length - 1)];
                return (
                  <tr key={s.id}>
                    <td>{fmtDate(s.startedAt)}, {fmtTime(s.startedAt)}</td>
                    <th scope="row">{a?.title ?? 'Deleted activity'}</th>
                    <td>
                      {status === 'completed' ? (
                        <span className="status status-done"><CircleCheck aria-hidden="true" />Finished</span>
                      ) : status === 'in_progress' ? (
                        <span className="status status-progress"><CircleDot aria-hidden="true" />In progress, step {s.currentPosition + 1}</span>
                      ) : (
                        <span className="status status-new"><CircleX aria-hidden="true" />Stopped at step {s.currentPosition + 1}{at ? `, ${at.title}` : ''}</span>
                      )}
                    </td>
                    <td>{s.finishedAt && status === 'completed' ? formatDuration((new Date(s.finishedAt).getTime() - new Date(s.startedAt).getTime()) / 1000) : 'Not finished'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

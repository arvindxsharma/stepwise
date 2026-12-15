import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { BellRing, CalendarPlus, ChevronLeft, ChevronRight, Pencil, Trash2 } from 'lucide-react';
import { repo } from '../../data';
import { useRepoQuery } from '../../data/hooks';
import { newId } from '../../data/ids';
import type { Activity, RepeatRule, Schedule, Weekday } from '../../data/types';
import { addDays, formatTime, toDateKey, weekOf } from '../../services/dates';
import { describeRepeat, occursOn, WEEKDAY_NAMES } from '../../services/schedule';
import { useApp } from '../../services/appStore';
import { EmptyState } from '../../ui/Controls';

const ORDER: Weekday[] = [1, 2, 3, 4, 5, 6, 0];
type RepeatKind = RepeatRule['kind'];

function ScheduleForm({ activities, initial, onDone }: { activities: Activity[]; initial: Schedule | null; onDone: () => void }) {
  const toast = useApp((s) => s.toast);
  const [activityId, setActivityId] = useState(initial?.activityId ?? activities[0]?.id ?? '');
  const [startDate, setStartDate] = useState(initial?.startDate ?? toDateKey(new Date()));
  const [time, setTime] = useState(initial?.time ?? '09:00');
  const [kind, setKind] = useState<RepeatKind>(initial?.repeatRule.kind ?? 'daily');
  const [days, setDays] = useState<Weekday[]>(initial?.repeatRule.kind === 'custom' ? initial.repeatRule.days : [1, 3, 5]);
  const [lead, setLead] = useState(initial?.reminderMinutesBefore ?? 10);
  const [active, setActive] = useState(initial?.active ?? true);
  const [error, setError] = useState('');

  const save = async () => {
    if (kind === 'custom' && days.length === 0) return setError('Choose at least one day.');
    if (!activityId) return setError('Choose an activity.');
    const repeatRule: RepeatRule = kind === 'custom' ? { kind, days: [...days].sort() } : { kind };
    await repo.saveSchedule({ id: initial?.id ?? newId(), activityId, startDate, time, repeatRule, reminderMinutesBefore: lead, active });
    const title = activities.find((a) => a.id === activityId)?.title;
    toast({ message: `${initial ? 'Updated' : 'Scheduled'} “${title}”: ${describeRepeat(repeatRule, startDate)} at ${formatTime(time)}.` });
    onDone();
  };

  return (
    <form
      className="sched-form card"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
      aria-labelledby="sched-form-h"
    >
      <h2 id="sched-form-h">{initial ? 'Change schedule' : 'Add to the schedule'}</h2>
      <div className="field">
        <label htmlFor="sf-act">Activity</label>
        <select id="sf-act" className="select" value={activityId} onChange={(e) => setActivityId(e.target.value)}>
          {activities.map((a) => (
            <option key={a.id} value={a.id}>{a.title}</option>
          ))}
        </select>
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="sf-date">Starts on</label>
          <input id="sf-date" type="date" className="input" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="sf-time">Time</label>
          <input id="sf-time" type="time" className="input" value={time} onChange={(e) => setTime(e.target.value)} required />
        </div>
      </div>
      <fieldset className="field">
        <legend className="field-label">Repeat</legend>
        <div className="radio-list">
          {([['once', 'Just once'], ['daily', 'Every day'], ['weekdays', 'Monday to Friday'], ['custom', 'Choose days']] as const).map(([k, label]) => (
            <label key={k} className="radio">
              <input type="radio" name="repeat" value={k} checked={kind === k} onChange={() => setKind(k)} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      {kind === 'custom' ? (
        <fieldset className="field">
          <legend className="field-label">Days</legend>
          <div className="day-picks">
            {ORDER.map((d) => (
              <label key={d} className="day-pick">
                <input
                  type="checkbox"
                  checked={days.includes(d)}
                  onChange={(e) => {
                    setError('');
                    setDays(e.target.checked ? [...days, d] : days.filter((x) => x !== d));
                  }}
                />
                <span aria-hidden="true">{WEEKDAY_NAMES[d].slice(0, 3)}</span>
                <span className="visually-hidden">{WEEKDAY_NAMES[d]}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}
      <div className="field">
        <label htmlFor="sf-lead">Reminder</label>
        <select id="sf-lead" className="select" value={lead} onChange={(e) => setLead(Number(e.target.value))}>
          {[0, 5, 10, 15, 30, 60].map((m) => (
            <option key={m} value={m}>{m === 0 ? 'At the start time' : `${m} minutes before`}</option>
          ))}
        </select>
      </div>
      <label className="check">
        <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
        Active (show in Today and send reminders)
      </label>
      {error ? <p className="field-error" role="alert">{error}</p> : null}
      <div className="dialog-actions">
        {initial ? <button type="button" className="btn btn-quiet" onClick={onDone}>Cancel</button> : null}
        <button type="submit" className="btn btn-primary">
          <CalendarPlus aria-hidden="true" />
          {initial ? 'Save changes' : 'Add to schedule'}
        </button>
      </div>
    </form>
  );
}

export function SchedulePage() {
  const { clientId = '' } = useParams();
  const toast = useApp((s) => s.toast);
  const [weekStart, setWeekStart] = useState(() => weekOf(new Date())[0]);
  const [editing, setEditing] = useState<Schedule | null>(null);
  const [formKey, setFormKey] = useState(0);
  const data = useRepoQuery(async () => {
    const activities = await repo.listActivities(clientId);
    const ids = new Set(activities.map((a) => a.id));
    const schedules = (await repo.listSchedules()).filter((s) => ids.has(s.activityId)).sort((a, b) => a.time.localeCompare(b.time));
    return { activities, schedules };
  }, [clientId]);

  useEffect(() => {
    document.title = 'Schedule, StepWise Studio';
  }, []);

  if (!data) return <div className="studio-pad" aria-busy="true" />;
  const week = weekOf(weekStart);
  const todayKey = toDateKey(new Date());
  const titleOf = (id: string) => data.activities.find((a) => a.id === id)?.title ?? 'Activity';

  const remove = async (s: Schedule) => {
    await repo.deleteSchedule(s.id);
    toast({ message: `Removed “${titleOf(s.activityId)}” from the schedule.`, actionLabel: 'Undo', onAction: () => void repo.saveSchedule(s) });
  };

  const range = `${week[0].toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} to ${week[6].toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;

  return (
    <div className="studio-pad schedule">
      <div className="page-head">
        <div>
          <h1>Schedule</h1>
          <p className="section-sub">Activities appear in Today on these days, with a reminder before they start.</p>
        </div>
      </div>

      {data.activities.length === 0 ? (
        <EmptyState icon={<CalendarPlus />} title="Nothing to schedule yet">Create an activity first, then come back to plan the week.</EmptyState>
      ) : (
        <div className="schedule-grid">
          <section aria-labelledby="week-h" className="week card">
            <div className="week-head">
              <h2 id="week-h">Week of {range}</h2>
              <div className="week-nav">
                <button className="btn btn-quiet btn-sm btn-icon" onClick={() => setWeekStart(addDays(weekStart, -7))} aria-label="Previous week"><ChevronLeft aria-hidden="true" /></button>
                <button className="btn btn-secondary btn-sm" onClick={() => setWeekStart(weekOf(new Date())[0])}>This week</button>
                <button className="btn btn-quiet btn-sm btn-icon" onClick={() => setWeekStart(addDays(weekStart, 7))} aria-label="Next week"><ChevronRight aria-hidden="true" /></button>
              </div>
            </div>
            <ol className="week-days" role="list">
              {week.map((day) => {
                const items = data.schedules.filter((s) => occursOn(s, day));
                const isToday = toDateKey(day) === todayKey;
                return (
                  <li key={day.toISOString()} className={`week-day${isToday ? ' today' : ''}`} aria-current={isToday ? 'date' : undefined}>
                    <h3 className="week-day-name">
                      <span className="wd-short">{day.toLocaleDateString(undefined, { weekday: 'short' })}</span>
                      <span className="wd-num">{day.getDate()}</span>
                      {isToday ? <span className="wd-today">Today</span> : null}
                    </h3>
                    {items.length ? (
                      <ul role="list" className="week-items">
                        {items.map((s) => (
                          <li key={s.id} className="week-item">
                            <time>{formatTime(s.time)}</time>
                            <span>{titleOf(s.activityId)}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="week-free">Free</p>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>

          <div className="schedule-side">
            <ScheduleForm key={editing?.id ?? `new-${formKey}`} activities={data.activities} initial={editing} onDone={() => { setEditing(null); setFormKey((k) => k + 1); }} />
            <section aria-labelledby="rules-h" className="rules">
              <h2 id="rules-h">All schedules</h2>
              {data.schedules.length === 0 ? <p className="section-sub">None yet.</p> : null}
              <ul role="list" className="rule-list">
                {data.schedules.map((s) => (
                  <li key={s.id} className={`rule card${s.active ? '' : ' inactive'}`}>
                    <div>
                      <p className="rule-title">{titleOf(s.activityId)}</p>
                      <p className="rule-meta">{describeRepeat(s.repeatRule, s.startDate)} at {formatTime(s.time)}</p>
                      <p className="rule-meta">
                        <BellRing aria-hidden="true" className="inline-icon" />
                        {s.reminderMinutesBefore ? `Reminder ${s.reminderMinutesBefore} min before` : 'Reminder at the start time'}
                        {s.active ? '' : '. Paused'}
                      </p>
                    </div>
                    <div className="rule-actions">
                      <button className="btn btn-quiet btn-sm" onClick={() => setEditing(s)} aria-label={`Change schedule for ${titleOf(s.activityId)}`}>
                        <Pencil aria-hidden="true" />
                        Change
                      </button>
                      <button className="btn btn-quiet btn-sm danger-text" onClick={() => void remove(s)} aria-label={`Remove schedule for ${titleOf(s.activityId)}`}>
                        <Trash2 aria-hidden="true" />
                        Remove
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}

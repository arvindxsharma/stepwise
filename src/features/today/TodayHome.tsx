import { Link, useNavigate } from 'react-router';
import { BellRing, Clock, LockKeyhole, Play, RotateCcw, Sparkles, Sunrise } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useActiveClient } from '../app/useActiveClient';
import { useDocumentTheme } from '../app/useDocumentTheme';
import { useToday, type TodayItem } from './useToday';
import { useReminders, SNOOZE_MINUTES } from './useReminders';
import { DEFAULT_SETTINGS } from '../../data/types';
import { formatLongDate, partOfDay, toDateKey } from '../../services/dates';
import { MediaImage } from '../../ui/MediaImage';
import { StatusBadge } from '../../ui/StatusBadge';
import { BrandMark } from '../../ui/BrandMark';
import { EmptyState } from '../../ui/Controls';

function useNow(intervalMs = 60_000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

const timeLabel = (d: Date) => d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

function ActivityCard({ item, now }: { item: TodayItem; now: Date }) {
  const { activity, status, position, stepCount, at } = item;
  const detail = status === 'progress' ? `step ${position + 1} of ${stepCount}` : undefined;
  const isNext = status !== 'done' && at !== null && at.getTime() - now.getTime() < 60 * 60_000 && at.getTime() - now.getTime() > -60 * 60_000;
  const action = status === 'done' ? 'Do it again' : status === 'progress' ? 'Keep going' : 'Start';
  const ActionIcon = status === 'done' ? RotateCcw : Play;
  return (
    <Link
      to={`/play/${activity.id}`}
      className={`day-card day-card-${status}${isNext ? ' is-next' : ''}`}
      aria-label={`${activity.title}${at ? `, at ${timeLabel(at)}` : ''}. ${status === 'done' ? 'Done' : status === 'progress' ? `In progress, ${detail}` : 'Not started'}. ${action}.`}
    >
      <MediaImage id={activity.coverImageId} alt="" decorative className="day-card-photo" />
      <div className="day-card-body">
        {isNext ? <span className="next-chip">Up next</span> : null}
        <h3 className="day-card-title">{activity.title}</h3>
        <p className="day-card-meta">
          <Clock aria-hidden="true" />
          <span>About {activity.estMinutes} minutes, {stepCount} steps</span>
        </p>
        <div className="day-card-foot">
          <StatusBadge status={status} detail={detail} />
          <span className="day-card-go" aria-hidden="true">
            <ActionIcon />
            {action}
          </span>
        </div>
      </div>
    </Link>
  );
}

export function TodayHome() {
  const client = useActiveClient();
  const settings = client?.settings ?? DEFAULT_SETTINGS;
  useDocumentTheme({ mode: 'user', theme: settings.theme, textSize: settings.textSize, reduceMotion: settings.reduceMotion });
  const now = useNow();
  const today = useToday(client, now);
  const { reminders, snooze, dismiss } = useReminders(client);
  const navigate = useNavigate();

  useEffect(() => {
    document.title = 'My day, StepWise';
  }, []);

  if (client === undefined || today === undefined) return <main className="today" aria-busy="true" />;

  const greeting = { morning: 'Good morning', afternoon: 'Good afternoon', evening: 'Good evening' }[partOfDay(now)];
  const doneCount = today.scheduled.filter((i) => i.status === 'done').length;

  return (
    <div className="today-shell">
      <a className="skip-link" href="#main">Skip to my day</a>
      <header className="today-top">
        <span className="brand">
          <BrandMark />
          StepWise
        </span>
        <Link to="/studio" className="btn btn-quiet btn-sm today-studio-link">
          <LockKeyhole aria-hidden="true" />
          Support worker
        </Link>
      </header>

      <main id="main" className="today">
        <section className="today-hero" aria-labelledby="greeting">
          <h1 id="greeting" className="today-greeting">
            {greeting}{client ? `, ${client.name}` : ''}.
          </h1>
          <p className="today-date">
            <Sunrise aria-hidden="true" />
            <span>Today is <time dateTime={toDateKey(now)}>{formatLongDate(now)}</time></span>
          </p>
          {today.scheduled.length > 0 ? (
            <p className="today-summary">
              {doneCount === today.scheduled.length
                ? 'You did everything for today. Well done.'
                : `${doneCount} of ${today.scheduled.length} things done today.`}
            </p>
          ) : null}
        </section>

        {reminders.map((r) => (
          <section key={r.occurrenceKey} className="reminder" aria-labelledby={`rem-${r.scheduleId}`}>
            <BellRing aria-hidden="true" className="reminder-icon" />
            <div className="reminder-text">
              <h2 id={`rem-${r.scheduleId}`}>It is almost time for {r.title}.</h2>
              <p>It starts at {timeLabel(r.at)}.</p>
            </div>
            <div className="reminder-actions">
              <button className="btn btn-primary" onClick={() => navigate(`/play/${r.activityId}`)}>
                <Play aria-hidden="true" />
                Start now
              </button>
              <button className="btn btn-secondary" onClick={() => void snooze(r.occurrenceKey)}>
                <Clock aria-hidden="true" />
                Remind me in {SNOOZE_MINUTES} minutes
              </button>
              <button className="btn btn-quiet" onClick={() => void dismiss(r.occurrenceKey)}>
                Not today
              </button>
            </div>
          </section>
        ))}

        {today.scheduled.length === 0 && today.other.length === 0 ? (
          <EmptyState icon={<Sparkles />} title="Nothing planned yet">
            Your support worker can add activities for you.
          </EmptyState>
        ) : null}

        {today.scheduled.length > 0 ? (
          <section aria-labelledby="day-heading">
            <h2 id="day-heading" className="today-section-title">My day</h2>
            <ol className="day-path" role="list">
              {today.scheduled.map((item) => (
                <li key={item.activity.id} className={`day-stop day-stop-${item.status}`}>
                  <time className="day-time" dateTime={item.at!.toTimeString().slice(0, 5)}>{timeLabel(item.at!)}</time>
                  <span className="day-node" aria-hidden="true" />
                  <ActivityCard item={item} now={now} />
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        {today.other.length > 0 ? (
          <section aria-labelledby="other-heading" className="today-other">
            <h2 id="other-heading" className="today-section-title">Any time</h2>
            <ul className="other-grid" role="list">
              {today.other.map((item) => (
                <li key={item.activity.id}>
                  <ActivityCard item={item} now={now} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </main>
    </div>
  );
}

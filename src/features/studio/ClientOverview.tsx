import { Link, useParams, useNavigate } from 'react-router';
import { useEffect } from 'react';
import { CalendarClock, ListOrdered, Plus, Sparkles } from 'lucide-react';
import { repo } from '../../data';
import { useRepoQuery } from '../../data/hooks';
import { newId, nowIso } from '../../data/ids';
import { describeRepeat } from '../../services/schedule';
import { formatTime } from '../../services/dates';
import { MediaImage } from '../../ui/MediaImage';
import { EmptyState } from '../../ui/Controls';

export function ClientOverview() {
  const { clientId = '' } = useParams();
  const navigate = useNavigate();
  const data = useRepoQuery(async () => {
    const client = await repo.getClient(clientId);
    const activities = await repo.listActivities(clientId);
    const rows = await Promise.all(
      activities.map(async (a) => ({ a, steps: (await repo.listSteps(a.id)).length, schedules: await repo.listSchedulesFor(a.id) })),
    );
    return { client, rows };
  }, [clientId]);

  useEffect(() => {
    if (data?.client) document.title = `${data.client.name}, StepWise Studio`;
  }, [data?.client]);

  if (!data?.client) return <div className="studio-pad" aria-busy="true" />;

  const create = async () => {
    const id = newId();
    await repo.saveActivity({ id, clientId, title: 'New activity', coverImageId: null, category: 'Home', estMinutes: 5, createdAt: nowIso(), updatedAt: nowIso() });
    await repo.saveStep({ id: newId(), activityId: id, position: 0, title: '', instruction: '', imageId: null, altText: '', audioId: null, timerSeconds: null, safetyNote: null });
    navigate(`/studio/c/${clientId}/a/${id}?new=1`);
  };

  return (
    <div className="studio-pad">
      <div className="page-head">
        <div>
          <h1>{data.client.name}’s activities</h1>
          <p className="section-sub">Choose an activity to edit its steps, or make a new one.</p>
        </div>
        <button className="btn btn-primary" onClick={() => void create()}>
          <Plus aria-hidden="true" />
          New activity
        </button>
      </div>
      {data.rows.length === 0 ? (
        <EmptyState icon={<Sparkles />} title={`No activities for ${data.client.name} yet`} action={
          <button className="btn btn-primary" onClick={() => void create()}>
            <Plus aria-hidden="true" />
            Create the first activity
          </button>
        }>
          Start with something done every day, like making a drink.
        </EmptyState>
      ) : (
        <ul className="act-grid" role="list">
          {data.rows.map(({ a, steps, schedules }) => (
            <li key={a.id}>
              <Link to={`/studio/c/${clientId}/a/${a.id}`} className="act-card card">
                <MediaImage id={a.coverImageId} alt="" decorative className="act-card-img" />
                <div className="act-card-body">
                  <h2>{a.title}</h2>
                  <p className="act-card-meta">
                    <ListOrdered aria-hidden="true" />
                    {steps} steps, about {a.estMinutes} min, {a.category}
                  </p>
                  <p className="act-card-meta">
                    <CalendarClock aria-hidden="true" />
                    {schedules.length ? schedules.map((s) => `${describeRepeat(s.repeatRule, s.startDate)} at ${formatTime(s.time)}`).join('; ') : 'Not scheduled'}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

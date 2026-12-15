import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { Copy, Download, Plus, Trash2 } from 'lucide-react';
import { repo } from '../../data';
import { useRepoQuery } from '../../data/hooks';
import { newId } from '../../data/ids';
import { CATEGORIES, DEFAULT_SETTINGS, type Activity, type Category, type Step } from '../../data/types';
import { useApp } from '../../services/appStore';
import { exportActivity } from '../../services/exportImport';
import { LivePreview } from './LivePreview';
import { PhotoPicker } from './PhotoPicker';
import { SortableStepList } from './SortableStepList';
import { StepFields } from './StepFields';

const blankStep = (activityId: string, position: number): Step => ({
  id: newId(), activityId, position, title: '', instruction: '', imageId: null, altText: '', audioId: null, timerSeconds: null, safetyNote: null,
});

export function ActivityEditor() {
  const { clientId = '', activityId = '' } = useParams();
  const [search, setSearch] = useSearchParams();
  const navigate = useNavigate();
  const toast = useApp((s) => s.toast);
  const announce = useApp((s) => s.announce);
  const client = useRepoQuery(() => repo.getClient(clientId), [clientId]);

  const [activity, setActivity] = useState<Activity | null>(null);
  const [steps, setSteps] = useState<Step[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const stepsRef = useRef<Step[]>([]);
  stepsRef.current = steps;
  const timers = useRef(new Map<string, { t: ReturnType<typeof setTimeout>; run: () => void }>());
  const titleRef = useRef<HTMLInputElement>(null);

  // Load once per activity; after that this screen owns the draft and writes through to storage.
  useEffect(() => {
    let alive = true;
    setMissing(false);
    Promise.all([repo.getActivity(activityId), repo.listSteps(activityId)]).then(([a, s]) => {
      if (!alive) return;
      if (!a) return setMissing(true);
      setActivity(a);
      setSteps(s);
      setSelectedId(s[0]?.id ?? null);
      document.title = `${a.title}, StepWise Studio`;
    });
    const pending = timers.current;
    return () => {
      alive = false;
      // Leaving the editor (or switching activity) saves anything still waiting.
      pending.forEach(({ t, run }) => {
        clearTimeout(t);
        run();
      });
      pending.clear();
    };
  }, [activityId]);

  useEffect(() => {
    if (activity && search.get('new')) {
      titleRef.current?.focus();
      titleRef.current?.select();
      setSearch({}, { replace: true });
    }
  }, [activity, search, setSearch]);

  const debounce = (key: string, fn: () => void, ms = 350) => {
    const prev = timers.current.get(key);
    if (prev) clearTimeout(prev.t);
    const run = () => {
      timers.current.delete(key);
      fn();
    };
    timers.current.set(key, { t: setTimeout(run, ms), run });
  };

  const updateActivity = (patch: Partial<Activity>) => {
    setActivity((a) => {
      if (!a) return a;
      const next = { ...a, ...patch };
      debounce('activity', () => void repo.saveActivity(next));
      return next;
    });
  };

  const updateStep = useCallback((id: string, patch: Partial<Step>) => {
    setSteps((list) => list.map((s) => (s.id === id ? { ...s, ...patch } : s)));
    // Save whatever the latest version is when the timer fires, so a reorder in between is never undone.
    debounce(`step:${id}`, () => {
      const latest = stepsRef.current.find((s) => s.id === id);
      if (latest) void repo.saveStep(latest);
    });
  }, []);

  const flush = () => {
    [...timers.current.values()].forEach(({ t, run }) => {
      clearTimeout(t);
      run();
    });
    return Promise.all(stepsRef.current.map((s) => repo.saveStep(s)));
  };

  const reorder = async (orderedIds: string[], movedId: string, newIndex: number) => {
    const next = orderedIds.map((id, position) => ({ ...steps.find((s) => s.id === id)!, position }));
    setSteps(next);
    await flush();
    await repo.reorderSteps(activityId, orderedIds);
    const moved = next.find((s) => s.id === movedId);
    announce(`Moved ${moved?.title || 'step'} to position ${newIndex + 1} of ${next.length}.`);
  };

  /** Updates the screen at once, then saves in the background. */
  const insertSteps = (afterIndex: number, newSteps: Step[]) => {
    const list = [...stepsRef.current];
    list.splice(afterIndex + 1, 0, ...newSteps);
    const next = list.map((s, position) => ({ ...s, position }));
    setSteps(next);
    stepsRef.current = next;
    return Promise.all(next.map((s) => repo.saveStep(s)));
  };

  const addStep = async () => {
    const s = blankStep(activityId, steps.length);
    setSelectedId(s.id);
    const saved = insertSteps(steps.length - 1, [s]);
    announce(`Step ${steps.length + 1} added.`);
    setTimeout(() => document.getElementById(`step-title-${s.id}`)?.focus(), 50);
    await saved;
  };

  const duplicateStep = async (index: number) => {
    const s = { ...steps[index], id: newId() };
    setSelectedId(s.id);
    await insertSteps(index, [s]);
    toast({ message: `Step ${index + 1} duplicated as step ${index + 2}.` });
  };

  const deleteStep = async (index: number) => {
    const removed = steps[index];
    const pendingSave = timers.current.get(`step:${removed.id}`);
    if (pendingSave) clearTimeout(pendingSave.t);
    timers.current.delete(`step:${removed.id}`);
    const next = steps.filter((s) => s.id !== removed.id).map((s, position) => ({ ...s, position }));
    setSteps(next);
    setSelectedId(next[Math.min(index, next.length - 1)]?.id ?? null);
    await repo.deleteStep(removed.id);
    toast({
      message: `Deleted step ${index + 1}${removed.title ? `, “${removed.title}”` : ''}.`,
      actionLabel: 'Undo',
      onAction: async () => {
        const list = [...stepsRef.current];
        list.splice(index, 0, removed);
        const restored = list.map((s, position) => ({ ...s, position }));
        setSteps(restored);
        setSelectedId(removed.id);
        for (const s of restored) await repo.saveStep(s);
        announce(`Step ${index + 1} restored.`);
      },
    });
  };

  const splitStep = async (index: number, parts: string[]) => {
    const base = steps[index];
    const titleFrom = (p: string) => p.replace(/[.!?]$/, '').split(/\s+/).slice(0, 6).join(' ');
    updateStep(base.id, { instruction: parts[0] });
    const extra = parts.slice(1).map((p, i) => ({ ...blankStep(activityId, index + 1 + i), title: titleFrom(p), altText: titleFrom(p), instruction: p }));
    await flush();
    await insertSteps(index, extra);
    toast({ message: `Split into ${parts.length} steps. Add a photo to each new step.` });
  };

  const exportJson = async () => {
    await flush();
    const data = await exportActivity(repo, activityId);
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${data.activity.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.stepwise.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast({ message: 'Exported. The file includes photos and voice notes.' });
  };

  const duplicateActivity = async () => {
    await flush();
    const copy = await repo.duplicateActivity(activityId);
    toast({ message: `Made a copy: “${copy.title}”.` });
    navigate(`/studio/c/${clientId}/a/${copy.id}`);
  };

  const deleteActivity = async () => {
    if (!activity) return;
    await flush();
    const savedSteps = await repo.listSteps(activityId);
    const schedules = await repo.listSchedulesFor(activityId);
    const snapshot = activity;
    await repo.deleteActivity(activityId);
    navigate(`/studio/c/${clientId}`);
    toast(
      {
        message: `Deleted “${snapshot.title}”.`,
        actionLabel: 'Undo',
        onAction: async () => {
          await repo.restoreActivity(snapshot, savedSteps, schedules);
          navigate(`/studio/c/${clientId}/a/${snapshot.id}`);
        },
      },
      10000,
    );
  };

  if (missing) return <p className="studio-pad">This activity was deleted.</p>;
  if (!activity) return <div className="studio-pad" aria-busy="true" />;

  const selectedIndex = Math.max(0, steps.findIndex((s) => s.id === selectedId));

  return (
    <div className="editor">
      <div className="editor-col">
        <section className="editor-meta card" aria-labelledby="meta-h">
          <h1 id="meta-h" className="visually-hidden">Edit activity: {activity.title}</h1>
          <div className="editor-meta-grid">
            <PhotoPicker label="Cover photo" imageId={activity.coverImageId} alt={activity.title} onChange={(id) => updateActivity({ coverImageId: id })} />
            <div className="editor-meta-fields">
              <div className="field">
                <label htmlFor="act-title">Activity name</label>
                <input
                  ref={titleRef}
                  id="act-title"
                  className="input input-title"
                  value={activity.title}
                  maxLength={60}
                  onChange={(e) => updateActivity({ title: e.target.value })}
                  aria-invalid={!activity.title.trim() || undefined}
                  aria-describedby={!activity.title.trim() ? 'act-title-err' : undefined}
                />
                {!activity.title.trim() ? <p id="act-title-err" className="field-error">Give the activity a short name.</p> : null}
              </div>
              <div className="field-row">
                <div className="field">
                  <label htmlFor="act-cat">Category</label>
                  <select id="act-cat" className="select" value={activity.category} onChange={(e) => updateActivity({ category: e.target.value as Category })}>
                    {CATEGORIES.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="act-min">Takes about (minutes)</label>
                  <input id="act-min" className="input" type="number" min={1} max={240} value={activity.estMinutes} onChange={(e) => updateActivity({ estMinutes: Math.max(1, Math.min(240, Number(e.target.value) || 1)) })} />
                </div>
              </div>
              <div className="editor-actions">
                <button className="btn btn-secondary btn-sm" onClick={() => void duplicateActivity()}>
                  <Copy aria-hidden="true" />
                  Duplicate
                </button>
                <button className="btn btn-secondary btn-sm" onClick={() => void exportJson()}>
                  <Download aria-hidden="true" />
                  Export
                </button>
                <button className="btn btn-danger btn-sm" onClick={() => void deleteActivity()}>
                  <Trash2 aria-hidden="true" />
                  Delete
                </button>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="steps-h" className="editor-steps">
          <div className="section-head">
            <h2 id="steps-h">Steps</h2>
            <p className="section-sub">{steps.length} {steps.length === 1 ? 'step' : 'steps'}. Drag, or use the arrows, to change the order.</p>
          </div>
          <SortableStepList
            steps={steps}
            selectedId={selectedId}
            onSelect={(id) => setSelectedId(id === selectedId ? null : id)}
            onReorder={(ids, moved, to) => void reorder(ids, moved, to)}
            renderEditor={(step, index) => (
              <StepFields
                step={step}
                index={index}
                onChange={(patch) => updateStep(step.id, patch)}
                onDuplicate={() => void duplicateStep(index)}
                onDelete={() => void deleteStep(index)}
                onSplit={(parts) => void splitStep(index, parts)}
                canDelete={steps.length > 1}
              />
            )}
          />
          <button className="btn btn-secondary add-step" onClick={() => void addStep()}>
            <Plus aria-hidden="true" />
            Add a step
          </button>
        </section>
      </div>

      <aside className="editor-preview" aria-label="Live preview">
        <LivePreview
          activityTitle={activity.title}
          steps={steps}
          index={Math.min(selectedIndex, Math.max(0, steps.length - 1))}
          onIndex={(i) => setSelectedId(steps[i]?.id ?? null)}
          settings={client?.settings ?? DEFAULT_SETTINGS}
        />
      </aside>
    </div>
  );
}

import { beforeEach, describe, expect, it } from 'vitest';
import { StepWiseDB } from './db';
import { DexieRepository } from './dexieRepository';
import { seedDemo } from './seed/seed';
import { exportActivity, importActivity, parseActivityExport, ImportError } from '../services/exportImport';

let repo: DexieRepository;
let n = 0;
beforeEach(() => {
  repo = new DexieRepository(new StepWiseDB(`test-${n++}`));
});

describe('DexieRepository', () => {
  it('seeds three demo activities with 5, 6 and 4 steps, plus history', async () => {
    const { clientId } = await seedDemo(repo);
    const acts = await repo.listActivities(clientId);
    const counts = Object.fromEntries(await Promise.all(acts.map(async (a) => [a.title, (await repo.listSteps(a.id)).length])));
    expect(counts).toEqual({ 'Make toast': 5, 'Get ready for the bus': 6, 'Take out the recycling': 4 });
    expect((await repo.listSessions(clientId)).length).toBeGreaterThan(15);
    expect(await repo.listClients()).toHaveLength(3);
  });

  it('reorders steps and keeps positions contiguous after a delete', async () => {
    const { clientId } = await seedDemo(repo);
    const [act] = await repo.listActivities(clientId);
    const steps = await repo.listSteps(act.id);
    const reversed = steps.map((s) => s.id).reverse();
    await repo.reorderSteps(act.id, reversed);
    expect((await repo.listSteps(act.id)).map((s) => s.id)).toEqual(reversed);
    await repo.deleteStep(reversed[1]);
    expect((await repo.listSteps(act.id)).map((s) => s.position)).toEqual(steps.slice(1).map((_, i) => i));
  });

  it('deletes an activity with its steps and schedules, and restores it for undo', async () => {
    const { clientId } = await seedDemo(repo);
    const [act] = await repo.listActivities(clientId);
    const steps = await repo.listSteps(act.id);
    const schedules = await repo.listSchedulesFor(act.id);
    await repo.deleteActivity(act.id);
    expect(await repo.listSteps(act.id)).toHaveLength(0);
    expect(await repo.listSchedulesFor(act.id)).toHaveLength(0);
    await repo.restoreActivity(act, steps, schedules);
    expect(await repo.listSteps(act.id)).toHaveLength(steps.length);
    expect(await repo.listSchedulesFor(act.id)).toHaveLength(1);
  });

  it('tracks a session from start to finish and finds it for resume', async () => {
    const { clientId } = await seedDemo(repo);
    const [act] = await repo.listActivities(clientId);
    const s = await repo.startSession(act.id, clientId);
    await repo.setSessionPosition(s.id, 2);
    expect((await repo.openSessionFor(act.id, clientId))?.currentPosition).toBe(2);
    await repo.finishSession(s.id, 'completed');
    const done = (await repo.listSessions(clientId)).find((x) => x.id === s.id);
    expect(done?.status).toBe('completed');
    expect(done?.finishedAt).not.toBeNull();
  });

  it('notifies subscribers after writes', async () => {
    let calls = 0;
    repo.subscribe(() => calls++);
    await repo.setMeta('x', 1);
    expect(calls).toBe(1);
  });
});

describe('export and import', () => {
  it('round-trips an activity with its media', async () => {
    const { clientId } = await seedDemo(repo);
    const [act] = await repo.listActivities(clientId);
    const data = await exportActivity(repo, act.id);
    expect(data.steps[0].image).toMatch(/^data:image\/svg\+xml/);
    const copy = await importActivity(repo, parseActivityExport(JSON.parse(JSON.stringify(data))), clientId);
    expect(copy.title).toBe(act.title);
    expect(await repo.listSteps(copy.id)).toHaveLength((await repo.listSteps(act.id)).length);
  });

  it('rejects files that are not StepWise activities', () => {
    expect(() => parseActivityExport({ hello: 'world' })).toThrow(ImportError);
    expect(() => parseActivityExport({ format: 'stepwise.activity', version: 1, activity: { title: 'X' }, steps: [{ title: 'a', instruction: 'b', image: 'javascript:alert(1)' }] })).toThrow(/media/);
  });
});

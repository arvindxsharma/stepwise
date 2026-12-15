import { db as defaultDb, type StepWiseDB } from './db';
import { newId, nowIso } from './ids';
import type { Repository } from './repository';
import { DEFAULT_SETTINGS, type Activity, type Client, type ClientSettings, type ID, type MediaType, type Schedule, type Session, type Step, type StepEvent, type Worker } from './types';

export class DexieRepository implements Repository {
  private listeners = new Set<() => void>();
  private db: StepWiseDB;

  constructor(db: StepWiseDB = defaultDb) {
    this.db = db;
  }

  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private changed<T>(value: T): T {
    this.listeners.forEach((l) => l());
    return value;
  }

  // workers
  getWorker() {
    return this.db.workers.toCollection().first();
  }
  async saveWorker(worker: Worker) {
    await this.db.workers.put(worker);
    this.changed(undefined);
  }

  // clients
  async listClients() {
    return (await this.db.clients.toArray()).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }
  getClient(id: ID) {
    return this.db.clients.get(id);
  }
  async createClient(name: string, workerId: ID) {
    const client: Client = { id: newId(), workerId, name, settings: { ...DEFAULT_SETTINGS }, createdAt: nowIso() };
    await this.db.clients.add(client);
    return this.changed(client);
  }
  async updateClientSettings(id: ID, settings: ClientSettings) {
    await this.db.clients.update(id, { settings });
    this.changed(undefined);
  }
  async renameClient(id: ID, name: string) {
    await this.db.clients.update(id, { name });
    this.changed(undefined);
  }

  // activities
  async listActivities(clientId: ID) {
    const list = await this.db.activities.where('clientId').equals(clientId).toArray();
    return list.sort((a, b) => a.title.localeCompare(b.title));
  }
  getActivity(id: ID) {
    return this.db.activities.get(id);
  }
  async saveActivity(activity: Activity) {
    await this.db.activities.put({ ...activity, updatedAt: nowIso() });
    this.changed(undefined);
  }
  async deleteActivity(id: ID) {
    await this.db.transaction('rw', [this.db.activities, this.db.steps, this.db.schedules], async () => {
      await this.db.steps.where('activityId').equals(id).delete();
      await this.db.schedules.where('activityId').equals(id).delete();
      await this.db.activities.delete(id);
    });
    this.changed(undefined);
  }
  async restoreActivity(activity: Activity, steps: Step[], schedules: Schedule[]) {
    await this.db.transaction('rw', [this.db.activities, this.db.steps, this.db.schedules], async () => {
      await this.db.activities.put(activity);
      await this.db.steps.bulkPut(steps);
      await this.db.schedules.bulkPut(schedules);
    });
    this.changed(undefined);
  }
  async duplicateActivity(id: ID) {
    const source = await this.db.activities.get(id);
    if (!source) throw new Error(`Activity ${id} not found`);
    const steps = await this.listSteps(id);
    const copy: Activity = { ...source, id: newId(), title: `${source.title} (copy)`, createdAt: nowIso(), updatedAt: nowIso() };
    await this.db.transaction('rw', [this.db.activities, this.db.steps], async () => {
      await this.db.activities.add(copy);
      // Media rows are immutable, so copies can safely share them.
      await this.db.steps.bulkAdd(steps.map((s) => ({ ...s, id: newId(), activityId: copy.id })));
    });
    return this.changed(copy);
  }

  // steps
  listSteps(activityId: ID) {
    return this.db.steps.where('[activityId+position]').between([activityId, -Infinity], [activityId, Infinity]).toArray();
  }
  async saveStep(step: Step) {
    await this.db.steps.put(step);
    await this.touch(step.activityId);
    this.changed(undefined);
  }
  async deleteStep(id: ID) {
    const step = await this.db.steps.get(id);
    if (!step) return;
    await this.db.transaction('rw', this.db.steps, async () => {
      await this.db.steps.delete(id);
      const rest = await this.listSteps(step.activityId);
      await Promise.all(rest.map((s, i) => this.db.steps.update(s.id, { position: i })));
    });
    await this.touch(step.activityId);
    this.changed(undefined);
  }
  async reorderSteps(activityId: ID, orderedIds: ID[]) {
    await this.db.transaction('rw', this.db.steps, async () => {
      await Promise.all(orderedIds.map((id, position) => this.db.steps.update(id, { position })));
    });
    await this.touch(activityId);
    this.changed(undefined);
  }
  private async touch(activityId: ID) {
    await this.db.activities.update(activityId, { updatedAt: nowIso() });
  }

  // media
  async putMedia(type: MediaType, blob: Blob) {
    const id = newId();
    await this.db.media.add({ id, type, blob, mime: blob.type, createdAt: nowIso() });
    return id;
  }
  getMedia(id: ID) {
    return this.db.media.get(id);
  }

  // schedules
  listSchedules() {
    return this.db.schedules.toArray();
  }
  listSchedulesFor(activityId: ID) {
    return this.db.schedules.where('activityId').equals(activityId).toArray();
  }
  async saveSchedule(schedule: Schedule) {
    await this.db.schedules.put(schedule);
    this.changed(undefined);
  }
  async deleteSchedule(id: ID) {
    await this.db.schedules.delete(id);
    this.changed(undefined);
  }

  // sessions
  async startSession(activityId: ID, clientId: ID) {
    const session = { id: newId(), activityId, clientId, startedAt: nowIso(), finishedAt: null, status: 'in_progress' as const, currentPosition: 0 };
    await this.db.sessions.add(session);
    return this.changed(session);
  }
  async openSessionFor(activityId: ID, clientId: ID) {
    const open = await this.db.sessions
      .where('[clientId+status]')
      .equals([clientId, 'in_progress'])
      .filter((s) => s.activityId === activityId)
      .toArray();
    return open.sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
  }
  async setSessionPosition(sessionId: ID, position: number) {
    await this.db.sessions.update(sessionId, { currentPosition: position });
    this.changed(undefined);
  }
  async finishSession(sessionId: ID, status: 'completed' | 'abandoned') {
    await this.db.sessions.update(sessionId, { status, finishedAt: nowIso() });
    this.changed(undefined);
  }
  async logEvent(sessionId: ID, stepId: ID, eventType: Parameters<Repository['logEvent']>[2]) {
    await this.db.stepEvents.add({ id: newId(), sessionId, stepId, eventType, timestamp: nowIso() });
  }
  async listSessions(clientId?: ID) {
    const rows = clientId
      ? await this.db.sessions.where('clientId').equals(clientId).toArray()
      : await this.db.sessions.toArray();
    return rows.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  }
  listEvents(sessionIds: ID[]) {
    return this.db.stepEvents.where('sessionId').anyOf(sessionIds).toArray();
  }

  async importHistory(sessions: Session[], events: StepEvent[]) {
    await this.db.transaction('rw', [this.db.sessions, this.db.stepEvents], async () => {
      await this.db.sessions.bulkPut(sessions);
      await this.db.stepEvents.bulkPut(events);
    });
    this.changed(undefined);
  }

  // meta
  async getMeta<T>(key: string) {
    return (await this.db.meta.get(key))?.value as T | undefined;
  }
  async setMeta<T>(key: string, value: T) {
    await this.db.meta.put({ key, value });
    this.changed(undefined);
  }

  async clearAll() {
    await this.db.transaction('rw', this.db.tables, async () => {
      await Promise.all(this.db.tables.map((t) => t.clear()));
    });
    this.changed(undefined);
  }
}

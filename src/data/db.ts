import Dexie, { type EntityTable } from 'dexie';
import type { Activity, Client, Media, MetaRow, Schedule, Session, Step, StepEvent, Worker } from './types';

/**
 * IndexedDB store. Index strings follow the SQL indexes in docs/schema.sql:
 * every foreign key is indexed, plus the compound indexes the queries need.
 */
export class StepWiseDB extends Dexie {
  workers!: EntityTable<Worker, 'id'>;
  clients!: EntityTable<Client, 'id'>;
  activities!: EntityTable<Activity, 'id'>;
  steps!: EntityTable<Step, 'id'>;
  media!: EntityTable<Media, 'id'>;
  schedules!: EntityTable<Schedule, 'id'>;
  sessions!: EntityTable<Session, 'id'>;
  stepEvents!: EntityTable<StepEvent, 'id'>;
  meta!: EntityTable<MetaRow, 'key'>;

  constructor(name = 'stepwise') {
    super(name);
    this.version(1).stores({
      workers: 'id',
      clients: 'id, workerId',
      activities: 'id, clientId, updatedAt',
      steps: 'id, activityId, [activityId+position]',
      media: 'id, type',
      schedules: 'id, activityId, active',
      sessions: 'id, activityId, clientId, status, startedAt, [clientId+status]',
      stepEvents: 'id, sessionId, stepId, eventType, timestamp',
      meta: 'key',
    });
  }
}

export const db = new StepWiseDB();

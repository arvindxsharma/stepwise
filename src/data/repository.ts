import type {
  Activity, Client, ClientSettings, ID, Media, MediaType, Schedule, Session, SessionStatus,
  Step, StepEvent, StepEventType, Worker,
} from './types';

/**
 * The only door between the UI and storage. The web app uses DexieRepository;
 * a native port implements the same contract over SQLite (see README, "Native ports").
 */
export interface Repository {
  // workers
  getWorker(): Promise<Worker | undefined>;
  saveWorker(worker: Worker): Promise<void>;

  // clients
  listClients(): Promise<Client[]>;
  getClient(id: ID): Promise<Client | undefined>;
  createClient(name: string, workerId: ID): Promise<Client>;
  updateClientSettings(id: ID, settings: ClientSettings): Promise<void>;
  renameClient(id: ID, name: string): Promise<void>;

  // activities and steps
  listActivities(clientId: ID): Promise<Activity[]>;
  getActivity(id: ID): Promise<Activity | undefined>;
  saveActivity(activity: Activity): Promise<void>;
  deleteActivity(id: ID): Promise<void>;
  /** Restores an activity and its steps exactly as they were, for undo. */
  restoreActivity(activity: Activity, steps: Step[], schedules: Schedule[]): Promise<void>;
  duplicateActivity(id: ID): Promise<Activity>;
  listSteps(activityId: ID): Promise<Step[]>;
  saveStep(step: Step): Promise<void>;
  deleteStep(id: ID): Promise<void>;
  /** Rewrites positions 0..n-1 in the given order, in one transaction. */
  reorderSteps(activityId: ID, orderedIds: ID[]): Promise<void>;

  // media
  putMedia(type: MediaType, blob: Blob): Promise<ID>;
  getMedia(id: ID): Promise<Media | undefined>;

  // schedules
  listSchedules(): Promise<Schedule[]>;
  listSchedulesFor(activityId: ID): Promise<Schedule[]>;
  saveSchedule(schedule: Schedule): Promise<void>;
  deleteSchedule(id: ID): Promise<void>;

  // sessions and events
  startSession(activityId: ID, clientId: ID): Promise<Session>;
  openSessionFor(activityId: ID, clientId: ID): Promise<Session | undefined>;
  setSessionPosition(sessionId: ID, position: number): Promise<void>;
  finishSession(sessionId: ID, status: Exclude<SessionStatus, 'in_progress'>): Promise<void>;
  logEvent(sessionId: ID, stepId: ID, eventType: StepEventType): Promise<void>;
  listSessions(clientId?: ID): Promise<Session[]>;
  listEvents(sessionIds: ID[]): Promise<StepEvent[]>;
  /** Bulk insert, used by the demo seed and by tests. */
  importHistory(sessions: Session[], events: StepEvent[]): Promise<void>;

  // key/value app state
  getMeta<T>(key: string): Promise<T | undefined>;
  setMeta<T>(key: string, value: T): Promise<void>;

  /** Wipes every table (demo reset). */
  clearAll(): Promise<void>;

  /** Notifies listeners after any write, so screens can re-query. */
  subscribe(listener: () => void): () => void;
}

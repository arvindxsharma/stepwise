/**
 * Domain model. Mirrors docs/schema.sql one-to-one (camelCase here, snake_case in SQL),
 * so the Dexie store can be swapped for SQLite (Qt / iOS) without touching the UI.
 */
export type ID = string;

export type ThemeName = 'light' | 'dark' | 'contrast';
export type TextSize = 'L' | 'XL' | 'XXL';

export interface ClientSettings {
  textSize: TextSize;
  theme: ThemeName;
  autoPlayAudio: boolean;
  /** Web Speech rate, 0.6 (slow) to 1.2 (brisk). */
  speechRate: number;
  showTimer: boolean;
  reduceMotion: boolean;
  /** Simple mode hides the Back button for people who find two choices confusing. */
  simpleMode: boolean;
  /** Plays a soft chime when a timer ends. Off by default: no alarms unless asked for. */
  timerSound: boolean;
}

export interface Worker {
  id: ID;
  name: string;
  pinHash: string;
  pinSalt: string;
  createdAt: string;
}

export interface Client {
  id: ID;
  workerId: ID;
  name: string;
  settings: ClientSettings;
  createdAt: string;
}

export type Category = 'Kitchen' | 'Getting out' | 'Home' | 'Self-care' | 'Other';
export const CATEGORIES: Category[] = ['Kitchen', 'Getting out', 'Home', 'Self-care', 'Other'];

export interface Activity {
  id: ID;
  clientId: ID;
  title: string;
  coverImageId: ID | null;
  category: Category;
  estMinutes: number;
  createdAt: string;
  updatedAt: string;
}

export interface Step {
  id: ID;
  activityId: ID;
  position: number;
  title: string;
  instruction: string;
  imageId: ID | null;
  altText: string;
  audioId: ID | null;
  timerSeconds: number | null;
  safetyNote: string | null;
}

export type MediaType = 'image' | 'audio';

export interface Media {
  id: ID;
  type: MediaType;
  blob: Blob;
  mime: string;
  createdAt: string;
}

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6; // Sunday = 0, like Date#getDay
export type RepeatRule =
  | { kind: 'once' }
  | { kind: 'daily' }
  | { kind: 'weekdays' }
  | { kind: 'custom'; days: Weekday[] };

export interface Schedule {
  id: ID;
  activityId: ID;
  /** Local date, YYYY-MM-DD. */
  startDate: string;
  /** Local time, HH:MM (24h). */
  time: string;
  repeatRule: RepeatRule;
  reminderMinutesBefore: number;
  active: boolean;
}

export type SessionStatus = 'in_progress' | 'completed' | 'abandoned';

export interface Session {
  id: ID;
  activityId: ID;
  clientId: ID;
  startedAt: string;
  finishedAt: string | null;
  status: SessionStatus;
  /** Index of the step on screen, so the player can offer "Continue from step 3?". */
  currentPosition: number;
}

export type StepEventType = 'viewed' | 'completed' | 'repeated' | 'back' | 'help' | 'audio_played';

export interface StepEvent {
  id: ID;
  sessionId: ID;
  stepId: ID;
  eventType: StepEventType;
  timestamp: string;
}

export interface MetaRow {
  key: string;
  value: unknown;
}

/** Portable activity format for export / import (media inlined as data URLs). */
export interface ActivityExport {
  format: 'stepwise.activity';
  version: 1;
  activity: Pick<Activity, 'title' | 'category' | 'estMinutes'> & { cover: string | null };
  steps: Array<Pick<Step, 'title' | 'instruction' | 'altText' | 'timerSeconds' | 'safetyNote'> & {
    image: string | null;
    audio: string | null;
  }>;
}

export const DEFAULT_SETTINGS: ClientSettings = {
  textSize: 'L',
  theme: 'light',
  autoPlayAudio: true,
  speechRate: 0.9,
  showTimer: true,
  reduceMotion: false,
  simpleMode: false,
  timerSound: false,
};

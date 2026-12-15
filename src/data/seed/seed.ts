import type { Repository } from '../repository';
import { newId } from '../ids';
import { DEFAULT_SETTINGS, type Session, type StepEvent, type Activity, type Category, type ID, type Schedule, type Step, type StepEventType, type Weekday } from '../types';
import { hashPin, newSalt } from '../../services/pin';
import { addDays, toDateKey } from '../../services/dates';
import { art, svgBlob, type ArtKey } from './illustrations';

export const DEMO_PIN = '1234';

interface StepSeed {
  art: ArtKey;
  title: string;
  instruction: string;
  timerSeconds?: number;
  safetyNote?: string;
  /** Typical seconds a person spends here, used to generate history. */
  typical: number;
}
interface ActivitySeed {
  title: string;
  category: Category;
  estMinutes: number;
  cover: ArtKey;
  time: string;
  repeat: Schedule['repeatRule'];
  steps: StepSeed[];
}

export function demoActivities(today: Date): ActivitySeed[] {
  const todayDow = today.getDay() as Weekday;
  return [
    {
      title: 'Make toast',
      category: 'Kitchen',
      estMinutes: 6,
      cover: 'butterToast',
      time: '08:00',
      repeat: { kind: 'daily' },
      steps: [
        { art: 'breadBag', title: 'Take out one slice of bread', instruction: 'Open the bread bag. Take out one slice.', typical: 20 },
        { art: 'breadInToaster', title: 'Put the bread in the toaster', instruction: 'Drop the slice into the slot at the top.', typical: 15 },
        { art: 'pushLever', title: 'Push the lever down', instruction: 'Push the side lever all the way down. It will click.', typical: 25 },
        { art: 'waitToast', title: 'Wait for the toast', instruction: 'Wait for the toast to pop up. It takes about two minutes.', timerSeconds: 120, typical: 125 },
        { art: 'butterToast', title: 'Spread the butter', instruction: 'Put the toast on a plate. Spread butter with a knife.', safetyNote: 'The toaster is hot. Touch only the lever and the toast.', typical: 60 },
      ],
    },
    {
      title: 'Get ready for the bus',
      category: 'Getting out',
      estMinutes: 15,
      cover: 'busStop',
      time: '09:15',
      repeat: { kind: 'weekdays' },
      steps: [
        { art: 'weather', title: 'Look at the weather', instruction: 'Look out the window. Is it sunny, rainy or cold?', typical: 20 },
        { art: 'shoes', title: 'Put on your shoes', instruction: 'Sit down. Put on both shoes and do them up.', typical: 120 },
        { art: 'jacket', title: 'Put on your jacket', instruction: 'Take your jacket from the hook. Zip it up.', typical: 60 },
        { art: 'wallet', title: 'Pack your wallet and bus pass', instruction: 'Put your wallet in your pocket. Your bus pass is inside.', typical: 45 },
        { art: 'keys', title: 'Take your keys', instruction: 'Your keys hang on the hook by the door.', typical: 30 },
        { art: 'lockDoor', title: 'Lock the door', instruction: 'Step outside. Lock the door with the yellow key.', safetyNote: 'Pull the handle to check the door is locked.', typical: 40 },
      ],
    },
    {
      title: 'Take out the recycling',
      category: 'Home',
      estMinutes: 8,
      cover: 'blueBin',
      time: '18:30',
      // Always includes today, so the demo day is never empty.
      repeat: { kind: 'custom', days: [...new Set<Weekday>([2, todayDow])].sort() as Weekday[] },
      steps: [
        { art: 'binBag', title: 'Lift the bag out', instruction: 'Open the bin under the sink. Lift the bag out.', typical: 30 },
        { art: 'tieBag', title: 'Tie the bag', instruction: 'Hold the two handles. Tie them in a knot.', typical: 45 },
        { art: 'blueBin', title: 'Take it to the blue bin', instruction: 'Carry the bag outside. Put it in the blue bin.', safetyNote: 'Hold the railing on the steps.', typical: 90 },
        { art: 'newBag', title: 'Put in a new bag', instruction: 'Take a new bag from the box. Open it inside the bin.', typical: 40 },
      ],
    },
  ];
}

/** Small deterministic PRNG so the demo history looks the same in every interview. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/** Clears everything and writes the demo worker, clients, activities, schedules and two weeks of history. */
export async function seedDemo(repo: Repository, now = new Date()): Promise<{ clientId: ID }> {
  await repo.clearAll();

  const salt = newSalt();
  const workerId = newId();
  await repo.saveWorker({ id: workerId, name: 'Sam', pinHash: await hashPin(DEMO_PIN, salt), pinSalt: salt, createdAt: now.toISOString() });

  const maya = await repo.createClient('Maya', workerId);
  await repo.updateClientSettings(maya.id, { ...DEFAULT_SETTINGS, textSize: 'XL' });
  await repo.createClient('Jordan', workerId);
  await repo.createClient('Priya', workerId);

  const artIds = new Map<ArtKey, ID>();
  const mediaFor = async (key: ArtKey) => {
    if (!artIds.has(key)) artIds.set(key, await repo.putMedia('image', svgBlob(art[key])));
    return artIds.get(key)!;
  };

  const created: Array<{ activity: Activity; steps: Step[]; seed: ActivitySeed }> = [];
  for (const a of demoActivities(now)) {
    const activity: Activity = {
      id: newId(), clientId: maya.id, title: a.title, category: a.category, estMinutes: a.estMinutes,
      coverImageId: await mediaFor(a.cover), createdAt: addDays(now, -21).toISOString(), updatedAt: now.toISOString(),
    };
    await repo.saveActivity(activity);
    const steps: Step[] = [];
    for (const [position, s] of a.steps.entries()) {
      const step: Step = {
        id: newId(), activityId: activity.id, position, title: s.title, instruction: s.instruction,
        imageId: await mediaFor(s.art), altText: s.title, audioId: null,
        timerSeconds: s.timerSeconds ?? null, safetyNote: s.safetyNote ?? null,
      };
      await repo.saveStep(step);
      steps.push(step);
    }
    await repo.saveSchedule({
      id: newId(), activityId: activity.id, startDate: toDateKey(addDays(now, -21)), time: a.time,
      repeatRule: a.repeat, reminderMinutesBefore: 10, active: true,
    });
    created.push({ activity, steps, seed: a });
  }

  await seedHistory(repo, maya.id, created, now);
  await repo.setMeta('activeClientId', maya.id);
  await repo.setMeta('seededAt', now.toISOString());
  return { clientId: maya.id };
}

/**
 * Writes history straight to the tables (bulk, one transaction): 14 past days, plus today showing
 * one Done, one In progress and one Not started activity.
 */
async function seedHistory(repo: Repository, clientId: ID, created: Array<{ activity: Activity; steps: Step[]; seed: ActivitySeed }>, now: Date) {
  const rand = rng(42);
  const sessions: Session[] = [];
  const events: StepEvent[] = [];

  const play = (activityIndex: number, start: Date, opts: { stopAt?: number } = {}) => {
    const { activity, steps, seed } = created[activityIndex];
    const id = newId();
    let t = start.getTime();
    const ev = (stepId: ID, eventType: StepEventType) => events.push({ id: newId(), sessionId: id, stepId, eventType, timestamp: new Date(t).toISOString() });
    let position = 0;
    for (const [i, step] of steps.entries()) {
      position = i;
      ev(step.id, 'viewed');
      ev(step.id, 'audio_played');
      if (opts.stopAt === i) break;
      const tricky = (activityIndex === 0 && i === 2) || (activityIndex === 1 && i === 1) || (activityIndex === 2 && i === 1);
      if (tricky && rand() < 0.6) {
        t += 8000;
        ev(step.id, 'repeated');
      }
      if (activityIndex === 1 && i === 4 && rand() < 0.3) {
        t += 5000;
        ev(step.id, 'help');
      }
      t += seed.steps[i].typical * 1000 * (0.7 + rand() * 0.8);
      ev(step.id, 'completed');
    }
    const done = opts.stopAt === undefined;
    sessions.push({
      id, activityId: activity.id, clientId, startedAt: start.toISOString(),
      finishedAt: done || start < addDays(now, -1) ? new Date(t).toISOString() : null,
      status: done ? 'completed' : start < addDays(now, -0.5) ? 'abandoned' : 'in_progress',
      currentPosition: done ? steps.length - 1 : position,
    });
  };

  for (let d = 14; d >= 1; d--) {
    const day = addDays(now, -d);
    const at = (h: number, m: number) => {
      const x = new Date(day);
      x.setHours(h, m + Math.floor(rand() * 15), 0, 0);
      return x;
    };
    if (rand() < 0.9) play(0, at(8, 0), rand() < 0.1 ? { stopAt: 2 } : {});
    if (day.getDay() >= 1 && day.getDay() <= 5) play(1, at(9, 10), rand() < 0.3 ? { stopAt: 4 } : {});
    if (d % 3 === 0) play(2, at(18, 30), rand() < 0.25 ? { stopAt: 2 } : {});
  }

  // Today: toast done, bus started (paused on step 3), recycling not started.
  const earlier = (mins: number) => new Date(now.getTime() - mins * 60_000);
  play(0, earlier(90));
  play(1, earlier(20), { stopAt: 2 });

  await repo.importHistory(sessions, events);
}

let seeding: Promise<void> | null = null;

/** Seeds on first launch only. Single-flight, so two callers never seed twice. */
export function ensureSeeded(repo: Repository): Promise<void> {
  seeding ??= (async () => {
    if (!(await repo.getWorker())) await seedDemo(repo);
  })();
  return seeding;
}

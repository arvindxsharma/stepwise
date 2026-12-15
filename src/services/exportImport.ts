import type { Repository } from '../data/repository';
import { CATEGORIES, type Activity, type ActivityExport, type ID, type Step } from '../data/types';
import { newId, nowIso } from '../data/ids';
import { blobToDataUrl, dataUrlToBlob } from './media';

async function mediaAsDataUrl(repo: Repository, id: ID | null) {
  if (!id) return null;
  const m = await repo.getMedia(id);
  return m ? blobToDataUrl(m.blob) : null;
}

export async function exportActivity(repo: Repository, activityId: ID): Promise<ActivityExport> {
  const activity = await repo.getActivity(activityId);
  if (!activity) throw new Error('That activity no longer exists.');
  const steps = await repo.listSteps(activityId);
  return {
    format: 'stepwise.activity',
    version: 1,
    activity: {
      title: activity.title,
      category: activity.category,
      estMinutes: activity.estMinutes,
      cover: await mediaAsDataUrl(repo, activity.coverImageId),
    },
    steps: await Promise.all(
      steps.map(async (s) => ({
        title: s.title,
        instruction: s.instruction,
        altText: s.altText,
        timerSeconds: s.timerSeconds,
        safetyNote: s.safetyNote,
        image: await mediaAsDataUrl(repo, s.imageId),
        audio: await mediaAsDataUrl(repo, s.audioId),
      })),
    ),
  };
}

export class ImportError extends Error {}

/** Validates untrusted JSON before anything touches the database. */
export function parseActivityExport(json: unknown): ActivityExport {
  const fail = (why: string): never => {
    throw new ImportError(`This file is not a StepWise activity: ${why}.`);
  };
  if (typeof json !== 'object' || json === null) fail('it is empty');
  const data = json as Partial<ActivityExport>;
  if (data.format !== 'stepwise.activity' || data.version !== 1) fail('the format label is missing');
  const a = data.activity;
  if (!a || typeof a.title !== 'string' || !a.title.trim()) fail('the activity has no title');
  if (!Array.isArray(data.steps) || data.steps.length === 0) fail('it has no steps');
  const isDataUrl = (v: unknown) => v === null || v === undefined || (typeof v === 'string' && /^data:(image|audio)\//.test(v));
  data.steps!.forEach((s, i) => {
    if (typeof s.title !== 'string' || typeof s.instruction !== 'string') fail(`step ${i + 1} is missing its words`);
    if (!isDataUrl(s.image) || !isDataUrl(s.audio)) fail(`step ${i + 1} has a media file we cannot read`);
  });
  if (!isDataUrl(a!.cover)) fail('the cover picture cannot be read');
  return data as ActivityExport;
}

export async function importActivity(repo: Repository, data: ActivityExport, clientId: ID): Promise<Activity> {
  const putIf = async (type: 'image' | 'audio', url: string | null | undefined) =>
    url ? repo.putMedia(type, dataUrlToBlob(url)) : null;

  const activity: Activity = {
    id: newId(),
    clientId,
    title: data.activity.title.trim().slice(0, 80),
    category: CATEGORIES.includes(data.activity.category) ? data.activity.category : 'Other',
    estMinutes: Math.max(1, Math.min(240, Number(data.activity.estMinutes) || 5)),
    coverImageId: await putIf('image', data.activity.cover),
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  await repo.saveActivity(activity);
  for (const [position, s] of data.steps.entries()) {
    const step: Step = {
      id: newId(),
      activityId: activity.id,
      position,
      title: s.title.slice(0, 80),
      instruction: s.instruction.slice(0, 300),
      altText: (s.altText || s.title).slice(0, 160),
      timerSeconds: typeof s.timerSeconds === 'number' && s.timerSeconds > 0 ? Math.min(s.timerSeconds, 3600) : null,
      safetyNote: s.safetyNote ? String(s.safetyNote).slice(0, 200) : null,
      imageId: await putIf('image', s.image),
      audioId: await putIf('audio', s.audio),
    };
    await repo.saveStep(step);
  }
  return activity;
}

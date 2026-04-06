import { adminDb, FieldValue } from './firebase.js';
import type { BotJob, JobStatus } from '../types/jobs.js';

const JOBS = 'botJobs';
const STATE = 'botState';
const MENTIONS = 'processedMentions';
const SAVED_VIDEOS = 'savedVideos';

export async function getBotState<T = Record<string, unknown>>(id: string): Promise<T | null> {
  const snap = await adminDb.collection(STATE).doc(id).get();
  return snap.exists ? (snap.data() as T) : null;
}

export async function setBotState(id: string, data: Record<string, unknown>) {
  await adminDb.collection(STATE).doc(id).set(
    { ...data, updatedAt: FieldValue.serverTimestamp() },
    { merge: true },
  );
}

export async function hasProcessedMention(postId: string): Promise<boolean> {
  const snap = await adminDb.collection(MENTIONS).doc(postId).get();
  return snap.exists;
}

export async function markMentionProcessed(postId: string, data: Record<string, unknown>) {
  await adminDb.collection(MENTIONS).doc(postId).set({
    ...data,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  }, { merge: true });
}

export async function createJob(job: BotJob) {
  await adminDb.collection(JOBS).doc(job.id).set({
    ...job,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
}

export async function updateJob(jobId: string, patch: Partial<BotJob> & { status?: JobStatus }) {
  await adminDb.collection(JOBS).doc(jobId).set({
    ...patch,
    updatedAt: FieldValue.serverTimestamp(),
  }, { merge: true });
}

export async function getQueuedJobs(limit = 3): Promise<BotJob[]> {
  const statuses: JobStatus[] = ['queued'];
  const snap = await adminDb.collection(JOBS)
    .where('status', 'in', statuses)
    .orderBy('createdAt', 'asc')
    .limit(limit)
    .get();

  return snap.docs.map((doc) => ({ id: doc.id, ...(doc.data() as Omit<BotJob, 'id'>) }));
}

export async function getJob(jobId: string): Promise<BotJob | null> {
  const snap = await adminDb.collection(JOBS).doc(jobId).get();
  return snap.exists ? ({ id: snap.id, ...(snap.data() as Omit<BotJob, 'id'>) }) : null;
}

export async function saveVideoRecord(videoId: string, data: Record<string, unknown>) {
  await adminDb.collection(SAVED_VIDEOS).doc(videoId).set({
    ...data,
    updatedAt: FieldValue.serverTimestamp(),
    createdAt: FieldValue.serverTimestamp(),
  }, { merge: true });
}

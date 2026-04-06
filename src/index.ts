import express from 'express';
import { env } from './config/env.js';
import { pollMentions } from './ingest/mentionPoller.js';
import { processQueuedJobs } from './jobs/jobWorker.js';
import { extractBotUserId } from './services/xClient.js';
import { logger } from './utils/logger.js';

const app = express();
app.use(express.json());

let pollerRunning = false;
let workerRunning = false;

async function runPollerSafely() {
  if (pollerRunning) return;
  pollerRunning = true;
  try {
    await pollMentions();
  } catch (error) {
    logger.error('Mention poller failed', error);
  } finally {
    pollerRunning = false;
  }
}

async function runWorkerSafely() {
  if (workerRunning) return;
  workerRunning = true;
  try {
    await processQueuedJobs();
  } catch (error) {
    logger.error('Job worker failed', error);
  } finally {
    workerRunning = false;
  }
}

app.get('/health', async (_req, res) => {
  const botUserId = await extractBotUserId();
  res.json({ ok: true, botUserId });
});

app.post('/internal/run-poll', async (_req, res) => {
  await runPollerSafely();
  res.json({ ok: true });
});

app.post('/internal/run-worker', async (_req, res) => {
  await runWorkerSafely();
  res.json({ ok: true });
});

app.listen(env.PORT, () => {
  logger.info(`kaspermotion-bot listening on :${env.PORT}`);

  setInterval(() => {
    void runPollerSafely();
  }, env.MENTION_POLL_INTERVAL_MS);

  setInterval(() => {
    void runWorkerSafely();
  }, env.JOB_WORKER_INTERVAL_MS);

  void runPollerSafely();
  void runWorkerSafely();
});

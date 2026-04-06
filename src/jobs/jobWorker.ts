import { randomUUID } from 'node:crypto';
import { env } from '../config/env.js';
import { updateJob, getQueuedJobs, saveVideoRecord } from '../services/jobStore.js';
import { resolveThreadPosts, resolveUrlModeAssets } from '../resolver/assetResolver.js';
import { generateScenesFromThread, generateScenesFromUrl } from '../services/kaspermotionClient.js';
import { replyToPost } from '../services/xClient.js';
import { truncate } from '../utils/text.js';
import { logger } from '../utils/logger.js';

function sourcePostUrl(postId: string) {
  return `https://x.com/${env.X_BOT_USERNAME}/status/${postId}`;
}

export async function processQueuedJobs() {
  const jobs = await getQueuedJobs(3);
  for (const job of jobs) {
    try {
      logger.info('Processing job', job.id, job.mode);
      await updateJob(job.id, { status: 'ingesting', error: null });

      let generation;
      let assetUrls: string[] = [];
      let threadPosts = job.threadPosts;

      if (job.mode === 'url') {
        assetUrls = await resolveUrlModeAssets(job.sourcePostId).then((assets) => assets.map((a) => a.url));
        await updateJob(job.id, { assetUrls });
        await updateJob(job.id, { status: 'generating' });
        generation = await generateScenesFromUrl(job.inputUrl!);
      } else {
        threadPosts = await resolveThreadPosts(job.sourcePostId);
        assetUrls = threadPosts.flatMap((post) => post.assets.map((asset) => asset.url));
        await updateJob(job.id, { threadPosts, assetUrls });
        await updateJob(job.id, { status: 'generating' });
        generation = await generateScenesFromThread(threadPosts, sourcePostUrl(job.sourcePostId));
      }

      const videoId = randomUUID();
      const shareUrl = `${env.KASPERMOTION_APP_BASE_URL}/share/${videoId}`;
      const title = generation.meta?.title || (job.mode === 'url' ? 'X-generated KasperMotion video' : 'KasperMotion thread video');
      const thumbnailUrl = generation.meta?.screenshot || assetUrls[0] || '';

      await updateJob(job.id, { status: 'saving' });
      await saveVideoRecord(videoId, {
        userId: 'x-bot',
        title,
        url: job.inputUrl || sourcePostUrl(job.sourcePostId),
        sceneCount: generation.scenes.length,
        scenes: generation.scenes,
        thumbnailUrl,
        isPublic: true,
        source: 'x-bot',
        sourcePostId: job.sourcePostId,
        mode: job.mode,
      });

      await updateJob(job.id, {
        status: 'replying',
        outputVideoId: videoId,
        outputUrl: shareUrl,
      });

      const reply = await replyToPost(
        job.sourcePostId,
        truncate(`Done. Your KasperMotion video is ready: ${shareUrl}`),
      );

      await updateJob(job.id, {
        status: 'completed',
        replyPostId: reply.data.id,
        outputVideoId: videoId,
        outputUrl: shareUrl,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown worker error';
      logger.error('Job failed', job.id, message);
      await updateJob(job.id, {
        status: 'failed',
        error: message,
      });
    }
  }
}

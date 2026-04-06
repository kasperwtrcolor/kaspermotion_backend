import { parseCommand } from '../parser/commandParser.js';
import { createJob, hasProcessedMention, markMentionProcessed } from '../services/jobStore.js';
import type { XPost } from '../services/xClient.js';
import { nowIso } from '../utils/time.js';

export async function createJobFromMention(post: XPost, botUsername: string) {
  const already = await hasProcessedMention(post.id);
  if (already) return null;

  const parsed = parseCommand(post.text, botUsername);
  if (!parsed) {
    await markMentionProcessed(post.id, {
      skipped: true,
      reason: 'No supported command detected',
    });
    return null;
  }

  const jobId = `job_${post.id}`;

  await createJob({
    id: jobId,
    sourcePostId: post.id,
    sourceConversationId: post.conversation_id,
    sourceUserId: post.author_id || 'unknown',
    mode: parsed.mode,
    commandText: parsed.normalizedText,
    inputUrl: parsed.inputUrl,
    status: 'queued',
    createdAt: nowIso(),
    updatedAt: nowIso(),
  });

  await markMentionProcessed(post.id, {
    skipped: false,
    jobId,
    sourceUserId: post.author_id || null,
  });

  return jobId;
}

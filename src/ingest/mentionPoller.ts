import { env } from '../config/env.js';
import { createJobFromMention } from '../jobs/createJobFromMention.js';
import { extractBotUserId, getMentions } from '../services/xClient.js';
import { getBotState, setBotState } from '../services/jobStore.js';
import { logger } from '../utils/logger.js';

const STATE_DOC = 'mentionsPoller';

export async function pollMentions() {
  const botUserId = await extractBotUserId();
  const state = await getBotState<{ lastSinceId?: string }>(STATE_DOC);
  const result = await getMentions(botUserId, state?.lastSinceId);

  const posts = [...(result.data ?? [])].reverse();
  if (posts.length === 0) return 0;

  for (const post of posts) {
    await createJobFromMention(post, env.X_BOT_USERNAME);
  }

  if (result.meta?.newest_id) {
    await setBotState(STATE_DOC, { lastSinceId: result.meta.newest_id, botUserId });
  }

  logger.info(`Polled ${posts.length} new mention(s)`);
  return posts.length;
}

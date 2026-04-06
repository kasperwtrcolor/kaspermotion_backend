import type { ResolvedAsset, ThreadPostSummary } from '../types/jobs.js';
import { getPost, searchConversation, type XMedia, type XPost } from '../services/xClient.js';

function mediaLookup(media: XMedia[] | undefined) {
  return new Map((media ?? []).map((item) => [item.media_key, item]));
}

function postAssets(post: XPost, media: XMedia[] | undefined): ResolvedAsset[] {
  const lookup = mediaLookup(media);
  const keys = post.attachments?.media_keys ?? [];
  return keys
    .map((key) => lookup.get(key))
    .filter(Boolean)
    .map((item) => ({
      url: item?.url || item?.preview_image_url || '',
      type: item?.type === 'animated_gif' ? 'gif' : (item?.type as ResolvedAsset['type']) || 'unknown',
      width: item?.width,
      height: item?.height,
      sourcePostId: post.id,
    }))
    .filter((item) => Boolean(item.url));
}

export async function resolveUrlModeAssets(sourcePostId: string) {
  const post = await getPost(sourcePostId);
  const directAssets = postAssets(post.data, post.includes?.media);
  return directAssets;
}

export async function resolveThreadPosts(sourcePostId: string): Promise<ThreadPostSummary[]> {
  const post = await getPost(sourcePostId);
  const conversationId = post.data.conversation_id || sourcePostId;
  const thread = await searchConversation(conversationId);

  const posts = (thread.data ?? []).sort((a, b) => {
    const tA = a.created_at ? Date.parse(a.created_at) : 0;
    const tB = b.created_at ? Date.parse(b.created_at) : 0;
    return tA - tB;
  });

  return posts.map((item) => ({
    id: item.id,
    text: item.text,
    createdAt: item.created_at,
    authorId: item.author_id,
    assets: postAssets(item, thread.includes?.media),
  }));
}

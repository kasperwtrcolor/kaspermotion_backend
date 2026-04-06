import { env } from '../config/env.js';
import { getAccessToken, refreshAccessTokenIfNeeded } from './xAuth.js';

type XHttpMethod = 'GET' | 'POST';

async function xFetch<T>(path: string, init: { method?: XHttpMethod; query?: Record<string, string | number | undefined>; body?: unknown; retry?: boolean } = {}) {
  const url = new URL(`https://api.x.com${path}`);
  if (init.query) {
    Object.entries(init.query).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
    });
  }

  const res = await fetch(url, {
    method: init.method ?? 'GET',
    headers: {
      Authorization: `Bearer ${getAccessToken()}`,
      'Content-Type': 'application/json',
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
  });

  if (res.status === 401 && init.retry !== false) {
    await refreshAccessTokenIfNeeded(true);
    return xFetch<T>(path, { ...init, retry: false });
  }

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`X API ${res.status} for ${path}: ${text}`);
  }

  return res.json() as Promise<T>;
}

export interface XPost {
  id: string;
  text: string;
  author_id?: string;
  created_at?: string;
  conversation_id?: string;
  attachments?: { media_keys?: string[] };
  referenced_tweets?: Array<{ type: string; id: string }>;
}

export interface XMedia {
  media_key: string;
  type: 'photo' | 'video' | 'animated_gif' | string;
  url?: string;
  preview_image_url?: string;
  width?: number;
  height?: number;
}

export async function getAuthenticatedBot() {
  return xFetch<{ data: { id: string; username: string; name: string } }>('/2/users/me', {
    query: { 'user.fields': 'username,name' },
  });
}

export async function getMentions(userId: string, sinceId?: string) {
  return xFetch<{
    data?: XPost[];
    includes?: { media?: XMedia[] };
    meta?: { newest_id?: string; oldest_id?: string; result_count?: number; next_token?: string };
  }>(`/2/users/${userId}/mentions`, {
    query: {
      max_results: env.MAX_MENTIONS_PER_POLL,
      since_id: sinceId,
      expansions: 'attachments.media_keys,referenced_tweets.id',
      'tweet.fields': 'author_id,created_at,conversation_id,attachments,referenced_tweets',
      'media.fields': 'media_key,type,url,preview_image_url,width,height',
    },
  });
}

export async function getPost(postId: string) {
  return xFetch<{
    data: XPost;
    includes?: { media?: XMedia[]; tweets?: XPost[] };
  }>(`/2/tweets/${postId}`, {
    query: {
      expansions: 'attachments.media_keys,referenced_tweets.id,referenced_tweets.id.attachments.media_keys',
      'tweet.fields': 'author_id,created_at,conversation_id,attachments,referenced_tweets',
      'media.fields': 'media_key,type,url,preview_image_url,width,height',
    },
  });
}

export async function searchConversation(conversationId: string) {
  return xFetch<{
    data?: XPost[];
    includes?: { media?: XMedia[] };
  }>('/2/tweets/search/recent', {
    query: {
      query: `conversation_id:${conversationId}`,
      max_results: env.MAX_THREAD_POSTS,
      expansions: 'attachments.media_keys',
      'tweet.fields': 'author_id,created_at,conversation_id,attachments',
      'media.fields': 'media_key,type,url,preview_image_url,width,height',
    },
  });
}

export async function replyToPost(inReplyToPostId: string, text: string) {
  return xFetch<{ data: { id: string; text: string } }>('/2/tweets', {
    method: 'POST',
    body: {
      text,
      reply: { in_reply_to_tweet_id: inReplyToPostId },
    },
  });
}

export async function extractBotUserId() {
  if (env.X_BOT_USER_ID) return env.X_BOT_USER_ID;
  const me = await getAuthenticatedBot();
  return me.data.id;
}

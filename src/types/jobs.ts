export type JobMode = 'url' | 'thread';
export type JobStatus =
  | 'queued'
  | 'ingesting'
  | 'generating'
  | 'saving'
  | 'replying'
  | 'completed'
  | 'failed';

export interface ResolvedAsset {
  url: string;
  type: 'photo' | 'video' | 'gif' | 'unknown';
  width?: number;
  height?: number;
  sourcePostId: string;
}

export interface ThreadPostSummary {
  id: string;
  text: string;
  createdAt?: string;
  authorId?: string;
  assets: ResolvedAsset[];
}

export interface BotJob {
  id: string;
  sourcePostId: string;
  sourceConversationId?: string;
  sourceUserId: string;
  sourceUsername?: string;
  mode: JobMode;
  commandText: string;
  inputUrl?: string;
  assetUrls?: string[];
  threadPosts?: ThreadPostSummary[];
  status: JobStatus;
  error?: string | null;
  outputVideoId?: string;
  outputUrl?: string;
  replyPostId?: string;
  createdAt: string;
  updatedAt: string;
}

import { env } from '../config/env.js';

export interface SceneGenerationResponse {
  scenes: Array<Record<string, unknown>>;
  meta?: {
    title?: string;
    description?: string;
    screenshot?: string;
  };
}

export async function generateScenesFromUrl(inputUrl: string): Promise<SceneGenerationResponse> {
  const res = await fetch(`${env.KASPERMOTION_APP_BASE_URL}/api/generate-scenes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      options: {
        url: inputUrl,
      },
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`KasperMotion generation failed: ${res.status} ${text}`);
  }

  return res.json() as Promise<SceneGenerationResponse>;
}

export async function generateScenesFromThread(threadPosts: Array<{ text: string; assets: Array<{ url: string }> }>, sourcePostUrl: string): Promise<SceneGenerationResponse> {
  const threadText = threadPosts.map((p, i) => `Post ${i + 1}: ${p.text}`).join('\n');
  const collectedAssets = threadPosts.flatMap((p) => p.assets.map((a) => a.url)).slice(0, 12);

  const res = await fetch(`${env.KASPERMOTION_APP_BASE_URL}/api/generate-scenes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      options: {
        subject: `Create a cinematic video from this X thread: ${threadText}`,
        url: sourcePostUrl,
        userUploadedAssets: collectedAssets.map((url, index) => ({
          id: `thread-asset-${index}`,
          role: index === 0 ? 'hero' : 'supporting',
          type: 'image',
          name: `Thread Asset ${index + 1}`,
          url,
        })),
      },
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`KasperMotion thread generation failed: ${res.status} ${text}`);
  }

  return res.json() as Promise<SceneGenerationResponse>;
}

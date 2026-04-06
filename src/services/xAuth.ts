import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

let accessToken = env.X_ACCESS_TOKEN;
let refreshToken = env.X_REFRESH_TOKEN;

export function getAccessToken() {
  return accessToken;
}

export async function refreshAccessTokenIfNeeded(force = false) {
  if (!force) return accessToken;

  const body = new URLSearchParams({
    refresh_token: refreshToken,
    grant_type: 'refresh_token',
    client_id: env.X_CLIENT_ID,
  });

  const basic = Buffer.from(`${env.X_CLIENT_ID}:${env.X_CLIENT_SECRET}`).toString('base64');
  const res = await fetch('https://api.x.com/2/oauth2/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: `Basic ${basic}`,
    },
    body,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to refresh X token: ${res.status} ${text}`);
  }

  const json = await res.json() as { access_token: string; refresh_token?: string };
  accessToken = json.access_token;
  if (json.refresh_token) refreshToken = json.refresh_token;
  logger.info('Refreshed X access token');
  return accessToken;
}

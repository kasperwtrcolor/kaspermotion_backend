import type { JobMode } from '../types/jobs.js';
import { normalizeWhitespace } from '../utils/text.js';

const URL_REGEX = /(https?:\/\/[^\s]+)/i;

export interface ParsedCommand {
  mode: JobMode;
  inputUrl?: string;
  normalizedText: string;
}

export function parseCommand(rawText: string, botUsername: string): ParsedCommand | null {
  const cleaned = normalizeWhitespace(
    rawText
      .replace(new RegExp(`@${botUsername}`, 'ig'), '')
      .trim(),
  );

  const urlMatch = cleaned.match(URL_REGEX);
  if (urlMatch) {
    return {
      mode: 'url',
      inputUrl: urlMatch[1],
      normalizedText: cleaned,
    };
  }

  if (/\b(thread|this thread|make a video from this|turn this thread into a video|use this thread)\b/i.test(cleaned)) {
    return {
      mode: 'thread',
      normalizedText: cleaned,
    };
  }

  return null;
}

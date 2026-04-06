export function truncate(input: string, max = 240) {
  if (input.length <= max) return input;
  return `${input.slice(0, max - 1)}…`;
}

export function normalizeWhitespace(input: string) {
  return input.replace(/\s+/g, ' ').trim();
}

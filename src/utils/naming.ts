import crypto from 'node:crypto';

/** Normalizes any string into a lowercase kebab-case package/directory slug. */
export function slugifyKebab(input: string): string {
  const cleaned = input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
  return cleaned || 'tulpar-app';
}

/** Converts a project name into valid Dart/Python snake_case identifier. */
export function toSnakeCase(input: string): string {
  let snake = slugifyKebab(input).replace(/-/g, '_');
  if (/^[0-9]/.test(snake)) {
    snake = `app_${snake}`;
  }
  return snake;
}

/** Converts a slug into a human-readable Title Case string. */
export function toTitleCase(input: string): string {
  return slugifyKebab(input)
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

/** Generates a cryptographically strong random hex secret (64 chars). */
export function generateSecret(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('hex');
}

/** Parses comma-separated or array CLI template values into normalized IDs. */
export function parseTemplateArgs(values: string[]): string[] {
  return values
    .flatMap((v) => v.split(','))
    .map((v) => v.trim().toLowerCase())
    .filter(Boolean);
}

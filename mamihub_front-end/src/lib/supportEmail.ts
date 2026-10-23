import { z } from 'zod';

/** One configured public mailbox, never a mailto URL or caller-supplied header list. */
export function supportEmail(value: unknown): string | undefined {
  if (typeof value !== 'string' || /[\r\n\0]/.test(value)) return undefined;
  const parsed = z.email().safeParse(value.trim());
  return parsed.success ? parsed.data : undefined;
}

export function supportMailto(email: string): string {
  return `mailto:${encodeURIComponent(email)}`;
}

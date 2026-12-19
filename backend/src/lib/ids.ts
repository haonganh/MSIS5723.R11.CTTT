import crypto from 'node:crypto';

const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export type IdPrefix = 'U' | 'BK' | 'P' | 'R';

/**
 * Generates a unique uppercase alphanumeric identifier with max length <= 20
 * without relying on COUNT(*) + 1.
 */
export function generateId(prefix: IdPrefix): string {
  const tsPart = Date.now().toString(36).toUpperCase().slice(-8).padStart(8, '0');
  const randomBytes = crypto.randomBytes(6);
  let randPart = '';
  for (let i = 0; i < randomBytes.length; i++) {
    randPart += ALPHABET[randomBytes[i]! % ALPHABET.length];
  }
  const id = `${prefix}${tsPart}${randPart}`;
  if (id.length > 20) {
    return id.slice(0, 20);
  }
  return id;
}

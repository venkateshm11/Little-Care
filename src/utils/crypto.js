const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Generates a cryptographically random ID suitable for idempotent Firestore writes.
 */
export function generateId(prefix = '') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    const id = crypto.randomUUID().replace(/-/g, '');
    return prefix ? `${prefix}_${id}` : id;
  }
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return prefix ? `${prefix}_${hex}` : hex;
}

/**
 * Generates a random, single-use invitation code with >60 bits of entropy.
 * Format: LC-XXXX-XXXX-XXXX (17 chars total, >= 10 chars required by rules).
 */
export function generateInviteCode() {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  const chars = Array.from(bytes, (b) => INVITE_ALPHABET[b % INVITE_ALPHABET.length]).join('');
  return `LC-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}`;
}

/**
 * Normalizes an invite code entered by Dudu (strips spaces, uppercases).
 */
export function normalizeInviteCode(raw) {
  return String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
}
